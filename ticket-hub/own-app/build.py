#!/usr/bin/env python3
"""Build the own-hosted hub (own-app/dist) from ticket-hub/index.html.

The hub's code is reused unchanged; this only
  * loads supabase.js + backend.js before it (they provide window.claude on top of Supabase),
  * holds the hub script back until someone has signed in,
  * swaps wording that talks about Claude accounts.
Run:  python3 own-app/build.py   (from ticket-hub/)
"""
import os, shutil, sys
here = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(here, '..', 'index.html'), encoding='utf-8').read()
cfg = open(os.path.join(here, 'config.js'), encoding='utf-8').read()

def rep(s, a, b, n=1):
    c = s.count(a)
    if c != n: sys.exit(f'build: expected {n}x {a[:70]!r}, found {c}')
    return s.replace(a, b)

APP = '<script>\n'
i = src.index('<script defer src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/')
j = src.index(APP, i)
head = """<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#0a1f4d">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="icon.svg">
<link rel="stylesheet" href="gate.css">
<script>""" + cfg.strip() + """</script>
<script src="supabase.js"></script>
<script src="backend.js"></script>
"""
out = src[:j] + head + '<script type="text/hub-app" id="hub-app">\n' + src[j + len(APP):]
out = ('<!doctype html>\n<html lang="en"><head>\n<meta charset="utf-8">\n'
       '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
       '<meta name="robots" content="noindex,nofollow">\n') + rep(out, '<meta name="claude:viewport-fit-sides" content="cover">\n', '')

out = rep(out, "Signed in to Claude</div>", "Signed in</div>")
out = rep(out, "${me.name?'Signed in to Claude as <b>'+esc(me.name)+'</b>. ':''}Not you? Sign in to Claude with your own account, then open this link again.", "${me.name?'Signed in as <b>'+esc(me.name)+'</b>. ':''}Not you? Use Sign out and sign in with your own login.")
out = rep(out, "<li>Share the hub with their Claude account from the Share menu.</li>", "<li>They create a login on the sign-in page.</li>")
out = rep(out, "Sign in to Claude first</b><span>Open this link while signed in to your Claude account, then create your hub account here.", "Sign in first</b><span>Sign in with your email login, then create your hub account here.")
out = rep(out, "<span>Signed in to Claude as ${esc(me.name||'you')}</span>", "<span>Signed in as ${esc(me.name||'you')}</span>")
out = rep(out, "'Each person uses their own Claude account and their own PIN.", "'Each person uses their own login and their own PIN.")
out = rep(out, "sent to your phone by Claude. Manage it in claude.ai → Scheduled tasks.", "After each cycle closes (15th and month end), the Dashboard shows a billing-day reminder with the statement and invoices for 5 days.")

dist = os.path.join(here, 'dist')
os.makedirs(dist, exist_ok=True)
open(os.path.join(dist, 'index.html'), 'w', encoding='utf-8').write(out)
for f in ['backend.js', 'supabase.js', 'gate.css', 'manifest.webmanifest', 'icon.svg', '_headers', 'vercel.json']:
    p = os.path.join(here, f)
    if os.path.exists(p): shutil.copy(p, os.path.join(dist, f))
kd=os.path.join(here,'..','kohler')
if os.path.isdir(kd):
    shutil.copytree(kd, os.path.join(dist,'kohler'), dirs_exist_ok=True)
print('built', os.path.join(dist, 'index.html'), len(out), 'bytes')
