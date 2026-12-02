// Airtable bridge for the own-hosted hub — READ ONLY.
// The hub calls Airtable exactly as it does on claude.ai, through Airtable's own MCP service
// (the only Airtable route that can read interface-only bases). Only the read tools below are
// allowed, so this function cannot create, change or delete anything in Airtable.
// Needs the secret AIRTABLE_TOKEN (Supabase → Edge Functions → Secrets). Only signed-in,
// active Admin / Office / Finance logins may call it.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOW = new Set(['list_bases', 'list_tables_for_base', 'list_records_for_table', 'list_records_for_page', 'list_pages_for_base']);
const MCP = 'https://mcp.airtable.com/mcp';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function rpc(token: string, sid: string | null, body: Record<string, unknown>) {
  const r = await fetch(MCP, {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer ' + token,
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
      'MCP-Protocol-Version': '2025-06-18',
      ...(sid ? { 'Mcp-Session-Id': sid } : {}),
    },
    body: JSON.stringify(body),
  });
  const next = r.headers.get('mcp-session-id') || sid;
  const text = await r.text();
  if (!r.ok && r.status !== 202) throw new Error('Airtable answered ' + r.status + ': ' + text.slice(0, 300));
  if (!('id' in body)) return { sid: next, msg: null };
  let msg: any = null;
  if ((r.headers.get('content-type') || '').includes('event-stream')) {
    for (const line of text.split('\n')) {
      if (!line.startsWith('data:')) continue;
      try { const j = JSON.parse(line.slice(5)); if (j.id === body.id) msg = j; } catch { /* keep looking */ }
    }
  } else if (text) msg = JSON.parse(text);
  return { sid: next, msg };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
    });
    const { data: { user } } = await sb.auth.getUser();
    if (!user) return json({ error: 'not_signed_in', message: 'Sign in first.' }, 401);
    const { data: p } = await sb.from('profiles').select('role,active').eq('id', user.id).single();
    if (!p || !p.active || !['admin', 'office', 'finance'].includes(p.role)) return json({ error: 'not_allowed', message: 'Only Admin and Office logins read Airtable.' }, 403);

    const { tool, input } = await req.json();
    if (!ALLOW.has(tool)) return json({ error: 'tool_not_allowed', message: 'Only reading is allowed.' }, 400);
    const token = Deno.env.get('AIRTABLE_TOKEN');
    if (!token) return json({ error: 'not_configured', message: 'Add the AIRTABLE_TOKEN secret in Supabase → Edge Functions → Secrets.' }, 503);

    const init = await rpc(token, null, { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ziar-imaar-hub', version: '1' } } });
    if (init.msg && init.msg.error) return json({ error: 'tool_error', message: String(init.msg.error.message || 'Airtable refused the connection') }, 502);
    await rpc(token, init.sid, { jsonrpc: '2.0', method: 'notifications/initialized' });
    const { msg } = await rpc(token, init.sid, { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: tool, arguments: input || {} } });
    if (!msg) return json({ error: 'tool_error', message: 'No answer from Airtable.' }, 502);
    if (msg.error) return json({ error: 'tool_error', message: String(msg.error.message || 'Airtable error') }, 502);
    const res = msg.result || {};
    const txt = (res.content || []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('');
    if (res.isError) return json({ error: 'tool_error', message: txt.slice(0, 500) }, 502);
    let payload = res.structuredContent;
    if (!payload) { try { payload = JSON.parse(txt); } catch { payload = { text: txt }; } }
    return json({ payload });
  } catch (e) {
    return json({ error: 'failed', message: String((e as Error).message || e).slice(0, 300) }, 502);
  }
});
