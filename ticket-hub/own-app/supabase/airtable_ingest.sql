-- Airtable → own website ticket copy (READ ONLY on the Airtable side).
-- A scheduled Claude task reads the Kohler "Service Visits" interface page through the claude.ai
-- Airtable connector (read tools only) and passes the records to public.airtable_ingest().
-- The merge rules are the same as the hub's mergeTicket(): fill in, never erase, never delete;
-- Airtable status always wins; Time In / Time Out follow the Airtable report.
-- Only server-side sessions (not website logins) can run it.

create or replace function private.at_txt(v jsonb) returns text language sql immutable as $$
  select case
    when v is null or v = 'null'::jsonb then ''
    when jsonb_typeof(v) = 'array' then coalesce((select string_agg(t, ', ') from (
        select private.at_txt(e) t from jsonb_array_elements(v) e) x
        where t <> '' and t !~ '^rec[A-Za-z0-9]{14}$'), '')
    when jsonb_typeof(v) = 'object' then coalesce(v->>'name', v->>'value', v->>'text', v->>'label', '')
    when jsonb_typeof(v) = 'string' then btrim(v #>> '{}')
    else v #>> '{}'
  end $$;

create or replace function private.at_blank(t text) returns boolean language sql immutable as $$
  select t is null or t ~* '^(?:[-–—\s.]*|to be updated|n/?a|none|tbc|tbd)$' $$;

create or replace function private.at_status(t text) returns text language sql immutable as $$
  select case
    when coalesce(t, '') = '' then null
    when lower(t) ~ 'cancel' then 'cancelled'
    when lower(t) ~ 'complet|done|closed|finish' then 'completed'
    when lower(t) ~ 'review' then 'review'
    when lower(t) ~ 'recheck|return|revisit' then 'recheck'
    when lower(t) ~ 'new|open|schedul|pending|progress|assign' then 'new'
    else null end $$;

-- recs: the records array from list_records_for_page (id + cellValuesByFieldId)
-- fetched: the fieldIds that were requested (a requested field missing from a record is empty)
create or replace function public.airtable_ingest(recs jsonb, fetched text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  F constant jsonb := '{"id":"fldeQqv7lHTCmVUEY","status":"fldBrRSoOS3ALf4uE","site":"fldts2oyConVvqDmh","sched":"fld3VOpNMNrwy7E2t","date":"fldQlpYIMVxZFdi8Y","emirate":"fldBAbXWQtEHmUZab","product":"fldmJb515lAik5tbn","contactedAt":"fldrVenEEAswYeLIJ","contact":"fldW97kxlOhPHNb8T","email":"fldItWS4tKxqMpNUT","loc":"fldNu75wRq85SaP2P","type":"fldV09dkwHvxVfvcr","category":"fldBCPLmttHp6OBFy","model":"fldsECcbBWn7WOaES","serial":"fld4ETvDvSpb68E4v","desc":"fldhjPID30gPkzfFi","instructions":"fldQWNzkLZTpIwCGQ","arrived":"fldV79ygiWwU5Vh9x","doneAt":"fldq6zc0sR0VCtgAk","washroom":"fldnyTAfRn2qRyb3l","findings":"fldQDk0DHtK82LOFF","work":"fldiMPrCFrpFkFCBs","nextAction":"fld1atTS7cL2GsG6V","outcome":"fldMrRIXmPWHBWh5T","returnVisit":"fldQrO3WyT2JV3Vwl","tech":"fldYitTWznnCfFgAV","feedback":"fldFLx49TnFbeULKp","inotes":"fldARE9VnNDZ2pHB8","inv":"fldP83r75NAb13cmF","photos":"fldHCRES1wYfgHoT8","issuePhotos":"fldO1omAQhREgmqyW","techDocs":"fldpDRrPWGciW3bLq"}';
  r jsonb; c jsonb; tid text; vid text; ex jsonb; n jsonb; p jsonb; t text; st text; k text; h text;
  made int := 0; upd int := 0; same int := 0; skip int := 0; changed text[] := '{}';
  now_iso text := to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"');
  files jsonb; old jsonb; a jsonb; fld text;
begin
  if session_user = 'authenticator' then raise exception 'not allowed' using errcode = '42501'; end if;
  for r in select * from jsonb_array_elements(coalesce(recs, '[]'::jsonb)) loop
    c := coalesce(r->'cellValuesByFieldId', r->'fields', '{}'::jsonb);
    tid := private.at_txt(c->(F->>'id'));
    if tid !~ '\d{1,5}\s*$' then skip := skip + 1; continue; end if;
    vid := lpad(substring(tid from '(\d{1,5})\s*$'), 4, '0');
    ex := null;
    select data into ex from public.tickets where tickets.id = vid;
    p := '{}'::jsonb;
    if tid ~ '[A-Za-z]' then p := p || jsonb_build_object('ref', tid); end if;
    -- visit date
    t := private.at_txt(c->(F->>'sched'));
    if t ~ '^\d{4}-\d{2}-\d{2}T' then
      if ex is null or left(coalesce(ex->>'scheduled', ''), 16) <> left(t, 16) then p := p || jsonb_build_object('scheduled', t); end if;
    else
      t := left(private.at_txt(c->(F->>'date')), 10);
      if t ~ '^\d{4}-\d{2}-\d{2}$' and (ex is null or left(coalesce(ex->>'scheduled', ''), 10) <> t) then p := p || jsonb_build_object('scheduled', t || 'T04:00:00.000Z'); end if;
    end if;
    -- Time In / Time Out always follow the Airtable report (also when empty) when those fields were read
    foreach k in array array['arrived:arrived', 'doneAt:finished'] loop
      if (F->>split_part(k, ':', 1)) = any(fetched) then
        t := private.at_txt(c->(F->>split_part(k, ':', 1))); h := split_part(k, ':', 2);
        if t !~ '^\d{4}-\d{2}-\d{2}T' then t := null; end if;
        if (ex is null and t is not null) or (ex is not null and left(coalesce(ex->>h, ''), 16) is distinct from left(coalesce(t, ''), 16)) then
          p := p || jsonb_build_object(h, t); end if;
      end if;
    end loop;
    t := private.at_txt(c->(F->>'contactedAt'));
    if t ~ '^\d{4}-\d{2}-\d{2}T' and (ex is null or left(coalesce(ex->>'contactedAt', ''), 16) <> left(t, 16)) then p := p || jsonb_build_object('contactedAt', t); end if;
    st := private.at_status(private.at_txt(c->(F->>'status')));
    if st is not null then p := p || jsonb_build_object('status', st); end if;
    foreach k in array array['contact:contact','type:type','category:category','model:model','serial:serial','instructions:instructions','findings:findings','work:work','nextAction:nextAction','outcome:outcome','feedback:customerFeedback','inotes:internalNotes','emirate:region','site:site','loc:address','product:product','desc:issue','tech:technician'] loop
      t := private.at_txt(c->(F->>split_part(k, ':', 1)));
      if not private.at_blank(t) then p := p || jsonb_build_object(split_part(k, ':', 2), t); end if;
    end loop;
    t := regexp_replace(private.at_txt(c->(F->>'email')), '^mailto:', '', 'i');
    if t ~ '@' then p := p || jsonb_build_object('email', t); end if;
    if jsonb_typeof(c->(F->>'washroom')) = 'array' then
      t := (select string_agg(private.at_txt(e), E'\n') from jsonb_array_elements(c->(F->>'washroom')) e);
    else t := private.at_txt(c->(F->>'washroom')); end if;
    if not private.at_blank(t) then p := p || jsonb_build_object('washroom', t); end if;
    if c->(F->>'returnVisit') = 'true'::jsonb then p := p || jsonb_build_object('returnVisit', 'Yes'); end if;
    -- photos and documents (only when those fields were read)
    if (F->>'photos') = any(fetched) then
      old := coalesce((select jsonb_object_agg(e->>'att', e) from jsonb_array_elements(coalesce(ex->'airtableFiles', '[]'::jsonb)) e), '{}'::jsonb);
      files := '[]'::jsonb;
      foreach k in array array['photos:report', 'issuePhotos:issue', 'techDocs:techdocs'] loop
        fld := split_part(k, ':', 2);
        if jsonb_typeof(c->(F->>split_part(k, ':', 1))) = 'array' then
          for a in select * from jsonb_array_elements(c->(F->>split_part(k, ':', 1))) loop
            if a->>'id' is null then continue; end if;
            files := files || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('att', a->>'id', 'name', coalesce(a->>'filename', 'file'),
              'type', coalesce(a->>'type', ''), 'size', coalesce((a->>'size')::numeric, 0), 'field', fld, 'asset', old->(a->>'id')->'asset')));
          end loop;
        end if;
      end loop;
      if jsonb_array_length(files) > 0 or jsonb_array_length(coalesce(ex->'airtableFiles', '[]'::jsonb)) > 0 then p := p || jsonb_build_object('airtableFiles', files); end if;
    end if;
    t := private.at_txt(c->(F->>'inv'));
    if not private.at_blank(t) and not coalesce((ex->>'billedOutside')::boolean, false) then p := p || jsonb_build_object('billingRef', t); end if;

    if ex is null then
      n := jsonb_build_object('id', vid, 'ref', 'EZR-KOHLER-SRV-26-' || vid, 'status', 'new', 'type', 'Inspection', 'priority', 'Normal', 'category', '', 'product', '', 'site', '', 'address', '', 'region', '', 'issue', '',
        'prepared', false, 'contactedAt', null, 'arrived', null, 'finished', null, 'findings', '', 'work', '', 'nextAction', '', 'outcome', '', 'returnVisit', 'No', 'technician', '', 'internalNotes', '',
        'parts', '[]'::jsonb, 'evidence', '[]'::jsonb, 'billingRef', '') || p
        || jsonb_build_object('source', 'airtable', 'airtableId', r->>'id', 'receivedAt', now_iso);
      n := n || jsonb_build_object('history', jsonb_build_array(jsonb_build_object('status', n->>'status', 'at', now_iso, 'note', 'Imported from Airtable')));
      insert into public.tickets(id, data) values (vid, n);
      made := made + 1; changed := changed || vid; continue;
    end if;
    n := ex;
    for k in select key from jsonb_each(p) loop
      if n->k is distinct from p->k then n := jsonb_set(n, array[k], p->k, true); end if;
    end loop;
    if r->>'id' is not null then n := n || jsonb_build_object('airtableId', r->>'id'); end if;
    if n = ex then same := same + 1; continue; end if;
    if p ? 'status' and p->>'status' is distinct from ex->>'status' then
      n := jsonb_set(n, '{history}', coalesce(ex->'history', '[]'::jsonb) || jsonb_build_array(jsonb_build_object('status', p->>'status', 'at', now_iso, 'note', 'Status from Airtable')));
    end if;
    if coalesce(n->>'source', '') = '' then n := n || jsonb_build_object('source', 'hub+airtable'); end if;
    update public.tickets set data = n where tickets.id = vid;
    upd := upd + 1; changed := changed || vid;
  end loop;
  insert into public.hub_docs(col, id, data) values ('atsync', 'last',
    jsonb_build_object('at', now_iso, 'read', jsonb_array_length(coalesce(recs, '[]'::jsonb)), 'made', made, 'upd', upd, 'same', same, 'skip', skip, 'ids', to_jsonb(changed)))
    on conflict (col, id) do update set data = excluded.data;
  return jsonb_build_object('read', jsonb_array_length(coalesce(recs, '[]'::jsonb)), 'new', made, 'updated', upd, 'unchanged', same, 'skipped', skip, 'tickets', to_jsonb(changed));
end $$;

revoke all on function public.airtable_ingest(jsonb, text[]) from public, anon, authenticated;

-- the ticket guard lets this server-side copy through (website logins always arrive as 'authenticator')
create or replace function public.guard_ticket_transition() returns trigger
language plpgsql security definer set search_path = '' as $function$
begin
  if session_user <> 'authenticator' and auth.uid() is null then
    return new;
  end if;
  if private.has_role('admin', 'office') then
    return new;
  end if;
  if private.has_role('technician') then
    if old.status not in ('new', 'recheck') then
      raise exception 'This visit has been submitted and can no longer be edited' using errcode = '42501';
    end if;
    if new.status not in (old.status, 'review') then
      raise exception 'Technicians can only submit a visit for review' using errcode = '42501';
    end if;
    if new.id <> old.id then
      raise exception 'A visit number cannot be changed' using errcode = '42501';
    end if;
    return new;
  end if;
  raise exception 'Your role cannot change visits' using errcode = '42501';
end;
$function$;
