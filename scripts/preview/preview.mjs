#!/usr/bin/env node
// The live preview's host-side wrapper (docker/docker-compose.preview.yaml).
// No dependencies: it runs with whatever Node writers already have.
//
//   node scripts/preview/preview.mjs start [--port N]   pull the image, check Docker, start, wait until ready
//   node scripts/preview/preview.mjs stop     stop it (the caches stay, in Docker volumes)
//   node scripts/preview/preview.mjs logs     follow its output
//   node scripts/preview/preview.mjs update [--port N]  pull the newest image and recreate the container
//   node scripts/preview/preview.mjs status   whether it's running, and what it's doing
//   node scripts/preview/preview.mjs login    log Docker in to ghcr.io with the GitHub CLI's credentials (once)
//
// The update check. The container has no GitHub credentials, so the wrapper
// compares the running image with the registry's :main, using the writer's
// own `docker login ghcr.io`. A small background process does it (started by
// start, update and logs, if it isn't running; stopped by stop; it exits by
// itself once the container has stopped), every DOCS_PREVIEW_CHECK_HOURS (3).
// When they differ it writes .preview-status/update-available, which the
// container reads (mounted at /status) and the overlay shows. Starting or
// updating removes it. A background process rather than a check only on each
// command, because writers keep the preview running for days and look at the
// browser, not the terminal; it's restarted by any command, so a reboot or a
// killed terminal costs at most one interval.
//
// Environment:
//   DOCS_PREVIEW_PORT         the port on this machine (3000); --port N on start and update does the same.
//                             A port chosen either way is remembered (.preview-status/port), so later
//                             commands keep it; --port 3000 goes back.
//   DOCS_PREVIEW_IMAGE        the image (ghcr.io/enterprisedb/docs-build-docusaurus-dev:main)
//   DOCS_PREVIEW_PULL=0       don't pull on start, and don't check for updates (a local image)
//   DOCS_PREVIEW_CHECK_HOURS  hours between update checks (3)
//   DOCS_PREVIEW_OPEN=0       don't open a browser once ready (macOS)
//   CHOKIDAR_USEPOLLING=1     poll for file changes, when edits don't reach the preview
//   DOCS_DEV_MAX_SERVERS, DOCS_DEV_MEMORY_GB   passed to the preview (see its --help)

import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const COMPOSE_FILE = path.join(ROOT, 'docker', 'docker-compose.preview.yaml');
const STATUS_DIR = path.join(ROOT, '.preview-status');
const FLAG = path.join(STATUS_DIR, 'update-available');
const PIDFILE = path.join(STATUS_DIR, 'update-checker.pid');
const CHECK_LOG = path.join(STATUS_DIR, 'update-checker.log');
const CONTAINER = 'edb-docs-preview';
const SERVICE = 'preview';
const IMAGE = process.env.DOCS_PREVIEW_IMAGE || 'ghcr.io/enterprisedb/docs-build-docusaurus-dev:main';
const DEFAULT_PORT = 3000;
const PORT_FILE = path.join(STATUS_DIR, 'port');
// The port on this machine, and the URL it gives: decided by choosePort()
// before any command runs, and passed to docker compose as DOCS_PREVIEW_PORT.
let PORT = DEFAULT_PORT;
let URL_BASE = `http://localhost:${PORT}/docs/`;
const STATUS_URL = 'http://127.0.0.1:3000/docs/__preview/status'; // inside the container
const PULL = !/^(0|false|no|off)$/i.test(process.env.DOCS_PREVIEW_PULL ?? '');
const CHECK_MS = Math.max(0.05, Number(process.env.DOCS_PREVIEW_CHECK_HOURS) || 3) * 3600_000;
const MIN_MEMORY_GB = 10;
const README = 'README.md, "Preview the docs locally"';

const log = (m = '') => console.log(m);
const warn = (m) => console.error(`\n! ${m.replace(/\n/g, '\n  ')}\n`);
class Fatal extends Error {}
const fail = (m) => {
  throw new Fatal(m);
};

/** Runs a command, capturing its output. */
function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts});
  if (r.error?.code === 'ENOENT') fail(`${cmd} isn't installed, or isn't on your PATH. See ${README}.`);
  return {ok: r.status === 0, status: r.status, out: (r.stdout ?? '').trim(), err: (r.stderr ?? '').trim()};
}
/** Runs a command with its output on this terminal. */
function runLive(cmd, args) {
  const r = spawnSync(cmd, args, {cwd: ROOT, stdio: 'inherit'});
  if (r.error?.code === 'ENOENT') fail(`${cmd} isn't installed, or isn't on your PATH. See ${README}.`);
  return r.status === 0;
}
const compose = (...args) => ['compose', '-f', COMPOSE_FILE, ...args];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---------------------------------------------------------------- Docker

function checkDocker() {
  const r = run('docker', ['info', '--format', '{{json .}}']);
  if (!r.ok) {
    fail(
      'Docker isn\'t running (or this terminal can\'t reach it). Start Docker Desktop, wait until it says\n' +
        `it's running, and try again.${r.err ? `\n\ndocker said: ${r.err.split('\n').slice(-3).join('\n')}` : ''}`,
    );
  }
  let info = {};
  try {
    info = JSON.parse(r.out);
  } catch {
    // an old docker: skip the memory check
  }
  const composeVersion = run('docker', ['compose', 'version', '--short']);
  if (!composeVersion.ok) fail(`This Docker has no "docker compose". Update Docker Desktop. See ${README}.`);
  return info;
}

function checkMemory(info) {
  const gb = Number(info.MemTotal) / 1024 ** 3;
  if (!gb) return;
  if (gb < MIN_MEMORY_GB - 0.5) {
    warn(
      `Docker has ${gb.toFixed(1)} GB of memory; the preview wants at least ${MIN_MEMORY_GB} GB. It will run, but more\n` +
        'slowly, and may restart product servers often.\n' +
        'To give Docker more: Docker Desktop > Settings > Resources > Memory limit, then Apply & restart.',
    );
  } else {
    log(`Docker has ${gb.toFixed(1)} GB of memory.`);
  }
}

const isDenied = (text) => /denied|unauthori[sz]ed|authentication required|403 Forbidden|no basic auth credentials/i.test(text);
const loginHelp = () =>
  'Docker isn\'t logged in to ghcr.io, or your login can\'t read the preview image. Log in (once) with:\n\n' +
  '  npm run login-preview\n\n' +
  `It uses the GitHub CLI (gh) and walks you through it. ${README} has the details,\n` +
  'and a way to log in without gh.';

function localImageExists() {
  return run('docker', ['image', 'inspect', IMAGE, '--format', '{{.Id}}']).ok;
}

function pull() {
  if (!PULL) {
    log('DOCS_PREVIEW_PULL=0: using the local image, without pulling.');
    if (!localImageExists()) fail(`There's no local image ${IMAGE}.`);
    return;
  }
  log(`Pulling ${IMAGE} (the first time takes a few minutes)...`);
  const r = spawnSync('docker', ['pull', IMAGE], {cwd: ROOT, stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8'});
  const err = r.stderr ?? '';
  if (r.status === 0) return;
  process.stderr.write(err);
  if (localImageExists()) {
    warn(`Couldn't pull the newest image, so this starts the one you already have.${isDenied(err) ? `\n\n${loginHelp()}` : ''}`);
    return;
  }
  if (isDenied(err)) fail(loginHelp());
  fail('Couldn\'t pull the preview image (see above). Check your network connection and try again.');
}

// ---------------------------------------------------------------- Port

export function parsePort(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1024 || n > 65535) fail(`--port wants a port number from 1024 to 65535, not "${value}".`);
  return n;
}

/** The port from --port, else DOCS_PREVIEW_PORT, else the remembered one, else 3000. */
function choosePort(args) {
  const i = args.indexOf('--port');
  const flag = i >= 0 ? args[i + 1] : args.find((a) => a.startsWith('--port='))?.slice('--port='.length);
  if (i >= 0 && flag == null) fail('--port wants a port number, as in --port 3001.');
  let saved = null;
  try {
    saved = fs.readFileSync(PORT_FILE, 'utf8').trim() || null;
  } catch {
    // none remembered
  }
  const chosen = flag ?? process.env.DOCS_PREVIEW_PORT ?? saved;
  return {port: chosen == null ? DEFAULT_PORT : parsePort(chosen)};
}

function usePort(port) {
  PORT = port;
  URL_BASE = `http://localhost:${port}/docs/`;
  process.env.DOCS_PREVIEW_PORT = String(port); // docker compose reads it (docker-compose.preview.yaml)
}

function rememberPort(port) {
  fs.mkdirSync(STATUS_DIR, {recursive: true});
  if (port === DEFAULT_PORT) fs.rmSync(PORT_FILE, {force: true});
  else fs.writeFileSync(PORT_FILE, `${port}\n`);
}

/** The port the running preview container publishes on this machine, or null. */
function publishedPort() {
  const r = run('docker', ['port', CONTAINER, '3000/tcp']);
  if (!r.ok) return null;
  const m = /:(\d+)\s*$/m.exec(r.out);
  return m ? Number(m[1]) : null;
}

/** Whether something already listens on `port` at `host` (EADDRINUSE); a host this machine lacks (no IPv6) counts as free. */
function listening(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', (e) => resolve(e.code === 'EADDRINUSE' || e.code === 'EACCES'));
    server.listen({port, host, exclusive: true}, () => server.close(() => resolve(false)));
  });
}

/**
 * Whether `port` is taken on this machine's loopback, by IPv4 or IPv6. Both
 * matter: "localhost" in the browser may be either, and on a Mac a program
 * listening on [::1]:3000 doesn't stop Docker publishing 127.0.0.1:3000, so
 * the preview would start and the browser reach the other program.
 */
export async function portInUse(port) {
  for (const host of ['127.0.0.1', '::1']) if (await listening(port, host)) return true;
  return false;
}

/** Fails, before anything starts, when the chosen port belongs to another program. */
async function checkPort() {
  if (containerState() === 'running' && publishedPort() === PORT) return; // the preview's own
  if (!(await portInUse(PORT))) return;
  let free = null;
  for (let p = PORT + 1; p <= PORT + 20 && free === null; p++) if (!(await portInUse(p))) free = p;
  fail(
    `Port ${PORT} is in use by another program on this machine (something already answers at localhost:${PORT}),\n` +
      'so the browser wouldn\'t reach the preview there. Stop that program, or start the preview on another port:\n\n' +
      `  npm run start -- --port ${free ?? PORT + 1}\n\n` +
      'The preview remembers the port you choose; `npm run start -- --port 3000` goes back.',
  );
}

function up() {
  fs.mkdirSync(STATUS_DIR, {recursive: true});
  const r = spawnSync('docker', compose('up', '-d', '--remove-orphans'), {cwd: ROOT, stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8'});
  if (r.status === 0) return;
  const err = r.stderr ?? '';
  process.stderr.write(err);
  if (/port is already allocated|address already in use|ports are not available/i.test(err)) {
    fail(
      `Port ${PORT} is in use by something else on this machine. Stop that, or use another port:\n\n` +
        `  npm run start -- --port ${PORT + 1}`,
    );
  }
  fail('Couldn\'t start the preview (see above).');
}

const containerState = () => {
  const r = run('docker', ['inspect', CONTAINER, '--format', '{{.State.Status}}']);
  return r.ok ? r.out : null;
};

/** The orchestrator's status JSON, read inside the container (no host networking involved). */
function readStatus() {
  const r = run('docker', [
    'exec',
    CONTAINER,
    'node',
    '-e',
    `fetch(${JSON.stringify(STATUS_URL)}).then((r) => r.text()).then((t) => process.stdout.write(t), () => process.exit(1))`,
  ]);
  if (!r.ok) return null;
  try {
    return JSON.parse(r.out);
  } catch {
    return null;
  }
}

function openBrowser(url) {
  if (/^(0|false|no|off)$/i.test(process.env.DOCS_PREVIEW_OPEN ?? '') || !process.stdout.isTTY) return;
  if (process.platform === 'darwin') spawn('open', [url], {stdio: 'ignore', detached: true}).unref();
}

async function waitUntilReady() {
  const started = Date.now();
  const elapsed = () => `${Math.round((Date.now() - started) / 1000)} s`;
  let shownUrl = false;
  let lastLine = '';
  const line = (text) => {
    if (text === lastLine) return;
    lastLine = text;
    log(text);
  };
  while (Date.now() - started < 20 * 60_000) {
    const state = containerState();
    if (state !== 'running') {
      log('');
      runLive('docker', compose('logs', '--tail', '40', SERVICE));
      fail(`The preview stopped (${state ?? 'no container'}); its last output is above.`);
    }
    const s = readStatus();
    if (s) {
      if (!shownUrl) {
        log(`\nThe preview is at ${URL_BASE}`);
        shownUrl = true;
      }
      if (s.phase === 'idle') {
        log(`Ready (${elapsed()}). Pages open a product's server the first time you visit one: that takes a few seconds.`);
        openBrowser(URL_BASE);
        return;
      }
      if (s.phase === 'error') {
        warn(
          `The preview started, but its last update failed:\n${(s.errors ?? []).slice(0, 8).join('\n')}\n\n` +
            'Fix the content and save, and it tries again. `npm run logs` shows more.',
        );
        return;
      }
      line(
        s.phase === 'starting'
          ? 'Reading the content (the first time takes about 2 minutes; later starts are quicker)...'
          : `Updating (${s.phase})...`,
      );
    } else {
      line('Waiting for the preview to answer...');
    }
    await sleep(2000);
  }
  warn(`The preview is taking a long time to start. \`npm run logs\` shows what it's doing; it's at ${URL_BASE}`);
}

// ---------------------------------------------------------------- updates

/** The running image's registry digests, and its id. */
function runningImage() {
  const id = run('docker', ['inspect', CONTAINER, '--format', '{{.Image}}']);
  if (!id.ok) return null;
  const digests = run('docker', ['image', 'inspect', id.out, '--format', '{{json .RepoDigests}}']);
  let repoDigests = [];
  try {
    repoDigests = JSON.parse(digests.out) ?? [];
  } catch {
    // none
  }
  return {id: id.out, digests: repoDigests.map((d) => d.split('@')[1]).filter(Boolean)};
}

/** The registry's digest for IMAGE, without downloading it: null when it can't tell. */
function remoteDigest() {
  const r = run('docker', ['buildx', 'imagetools', 'inspect', IMAGE, '--format', '{{json .Manifest}}']);
  if (r.ok) {
    try {
      return {digest: JSON.parse(r.out).digest};
    } catch {
      // fall through
    }
  }
  return {digest: null, error: r.err || r.out};
}

/**
 * Compares the running image with the registry's. Returns 'current', 'update'
 * or 'unknown' (with why).
 */
export function compareImages(running, remote) {
  if (!running) return {result: 'unknown', why: 'the preview isn\'t running'};
  if (!remote.digest) return {result: 'unknown', why: `couldn't read the registry: ${remote.error ?? 'no digest'}`};
  if (!running.digests.length) return {result: 'unknown', why: 'the running image was built locally, not pulled'};
  if (running.digests.includes(remote.digest)) return {result: 'current'};
  return {result: 'update', digest: remote.digest};
}

function checkForUpdate() {
  const verdict = compareImages(runningImage(), remoteDigest());
  if (verdict.result === 'update') {
    fs.mkdirSync(STATUS_DIR, {recursive: true});
    const text = `a newer image was published (${verdict.digest.slice(7, 19)})\n`;
    if (!fs.existsSync(FLAG) || fs.readFileSync(FLAG, 'utf8') !== text) fs.writeFileSync(FLAG, text);
  } else if (verdict.result === 'current') {
    fs.rmSync(FLAG, {force: true});
  }
  return verdict;
}

const clearFlag = () => fs.rmSync(FLAG, {force: true});

function readPid() {
  try {
    const pid = Number(fs.readFileSync(PIDFILE, 'utf8').trim());
    return pid > 0 ? pid : null;
  } catch {
    return null;
  }
}

/** Whether pid is a running update checker of this wrapper (not a reused pid). */
function isChecker(pid) {
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  if (process.platform === 'win32') return true;
  const r = run('ps', ['-p', String(pid), '-o', 'command=']);
  return r.ok && r.out.includes('preview.mjs') && r.out.includes('watch-updates');
}

function ensureChecker() {
  if (!PULL) return;
  const pid = readPid();
  if (pid && isChecker(pid)) return;
  fs.mkdirSync(STATUS_DIR, {recursive: true});
  const out = fs.openSync(CHECK_LOG, 'a');
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), 'watch-updates'], {
    cwd: ROOT,
    detached: true,
    stdio: ['ignore', out, out],
    env: process.env,
    windowsHide: true,
  });
  fs.writeFileSync(PIDFILE, `${child.pid}\n`);
  child.unref();
}

function stopChecker() {
  const pid = readPid();
  if (pid && isChecker(pid)) {
    try {
      process.kill(pid);
    } catch {
      // gone already
    }
  }
  fs.rmSync(PIDFILE, {force: true});
}

/** The background checker's loop: exits once the container has stopped. */
async function watchUpdates() {
  const stamp = () => new Date().toISOString();
  // Keep the log short: the last 200 lines from earlier runs.
  try {
    const lines = fs.readFileSync(CHECK_LOG, 'utf8').split('\n');
    if (lines.length > 400) fs.writeFileSync(CHECK_LOG, lines.slice(-200).join('\n'));
  } catch {
    // no log yet
  }
  console.log(`${stamp()} update checker started (pid ${process.pid}, every ${(CHECK_MS / 3600_000).toFixed(2)} h)`);
  let next = Date.now() + 60_000; // the first check soon after start (start has just pulled)
  for (;;) {
    if (containerState() !== 'running') {
      console.log(`${stamp()} the preview isn't running: exiting`);
      break;
    }
    if (readPid() !== process.pid) {
      console.log(`${stamp()} another checker took over: exiting`);
      return;
    }
    if (Date.now() >= next) {
      try {
        const v = checkForUpdate();
        console.log(`${stamp()} ${v.result}${v.why ? `: ${v.why}` : ''}${v.digest ? ` (${v.digest})` : ''}`);
      } catch (e) {
        console.log(`${stamp()} check failed: ${e.message}`);
      }
      next = Date.now() + CHECK_MS;
    }
    await sleep(Math.min(60_000, Math.max(1000, next - Date.now())));
  }
  if (readPid() === process.pid) fs.rmSync(PIDFILE, {force: true});
}

// ---------------------------------------------------------------- commands

async function start() {
  const info = checkDocker();
  checkMemory(info);
  await checkPort();
  pull();
  log(`Starting the preview on port ${PORT}...`);
  up();
  rememberPort(PORT);
  clearFlag();
  ensureChecker();
  await waitUntilReady();
  log('\n`npm run logs` follows its output; `npm run stop` stops it.');
}

// ---------------------------------------------------------------- Login
//
// `npm run login-preview`: logs Docker in to ghcr.io with the writer's GitHub
// CLI credentials. Two steps:
//   1. gh is logged in to github.com with a token that can read packages
//      (read:packages, or write:packages, which includes it): `gh auth login`
//      or `gh auth refresh` add the scope through the browser if it's
//      missing. Then it checks the token can read the preview's package,
//      which is where EnterpriseDB's SSO shows: gh's token has to be
//      authorized for the organization, and GitHub supplies the URL for that.
//   2. `docker login ghcr.io`, with the gh account's login as the username
//      and `gh auth token` as the password, passed on stdin. The token is held
//      in memory only: never printed, never on a command line (where `ps`
//      shows it), never written by this script. Docker stores it in its
//      credential store (on a Mac, the keychain), as `docker login` always
//      does.
// gh's token usually doesn't expire, so this is a one-time step; run it again
// if Docker's login stops working (a revoked token, `gh auth logout`).

const GH_HOST = 'github.com';
const REGISTRY = 'ghcr.io';
// The package behind IMAGE: ghcr.io/<org>/<name>:<tag>.
const [, PACKAGE_ORG, PACKAGE_NAME] = /^ghcr\.io\/([^/]+)\/([^:@]+)/.exec(IMAGE) ?? [];
const READ_PACKAGES = ['read:packages', 'write:packages', 'delete:packages'];

/** Runs gh, capturing its output; fails with install directions if it's missing. */
function gh(args, opts = {}) {
  const r = spawnSync('gh', args, {cwd: ROOT, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, ...opts});
  if (r.error?.code === 'ENOENT') {
    fail(
      'The GitHub CLI (gh) isn\'t installed, or isn\'t on your PATH. Install it (on a Mac: brew install gh;\n' +
        `otherwise https://cli.github.com), then run npm run login-preview again. See ${README}.`,
    );
  }
  return {ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr ?? '').trim()};
}

/** Splits `gh api --include` output into its status, lower-cased headers and body. */
export function parseIncluded(text) {
  const normalized = text.replace(/\r\n/g, '\n');
  const split = normalized.indexOf('\n\n');
  const head = split < 0 ? normalized : normalized.slice(0, split);
  const body = split < 0 ? '' : normalized.slice(split + 2);
  const headers = {};
  for (const line of head.split('\n').slice(1)) {
    const i = line.indexOf(':');
    if (i > 0) headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
  }
  return {status: Number(/^\S+\s+(\d{3})/.exec(head)?.[1]) || null, headers, body};
}

/** The scopes an X-OAuth-Scopes header lists. */
export const scopesOf = (header) => new Set((header ?? '').split(',').map((s) => s.trim()).filter(Boolean));

/** gh's account on github.com and its token's scopes, or null when gh isn't logged in. */
function ghAccount() {
  const r = gh(['api', '--hostname', GH_HOST, '--include', 'user']);
  if (!r.ok) return null;
  const {headers, body} = parseIncluded(r.out);
  let login = null;
  try {
    login = JSON.parse(body).login ?? null;
  } catch {
    // not JSON: treated as not logged in
  }
  if (!login) return null;
  // No X-OAuth-Scopes: a fine-grained token, whose permissions aren't listed;
  // the package check below decides.
  const scopes = 'x-oauth-scopes' in headers ? scopesOf(headers['x-oauth-scopes']) : null;
  return {login, scopes};
}

export const canReadPackages = (scopes) => scopes === null || READ_PACKAGES.some((s) => scopes.has(s));

/** Whether gh's token can see the preview's package: {ok} or {why, ssoUrl, detail}. */
function checkPackageAccess() {
  if (!PACKAGE_ORG || !PACKAGE_NAME) return {ok: true}; // a local image: nothing to check
  const r = gh(['api', '--hostname', GH_HOST, '--include', `/orgs/${PACKAGE_ORG}/packages/container/${encodeURIComponent(PACKAGE_NAME)}`]);
  if (r.ok) return {ok: true};
  const {status, headers} = parseIncluded(r.out);
  const sso = headers['x-github-sso'];
  const ssoUrl = /url=(\S+)/.exec(sso ?? '')?.[1] ?? null;
  if (sso || /SAML|single sign-on/i.test(r.out + r.err)) return {why: 'sso', ssoUrl};
  return {why: status === 404 ? 'not-found' : 'other', detail: r.err.split('\n').slice(-2).join('\n')};
}

/** When gh uses a token from the environment, it can't log in or add scopes itself. */
function envTokenNote() {
  const name = ['GH_TOKEN', 'GITHUB_TOKEN'].find((n) => process.env[n]);
  return name
    ? `\n\ngh is using the token in your ${name} environment variable, so it can't change that token's scopes.\n` +
        `Unset it in this terminal (unset ${name}) and run npm run login-preview again, or give that token the\n` +
        'read:packages scope.'
    : '';
}

async function login() {
  // 1. gh, logged in, with a token that can read packages.
  let account = ghAccount();
  if (!account) {
    if (envTokenNote()) fail(`gh can't reach GitHub with the token it has.${envTokenNote()}`);
    log(
      'Logging in to GitHub with the GitHub CLI. It opens your browser: sign in to GitHub there and approve the\n' +
        'GitHub CLI. If GitHub asks to authorize it for EnterpriseDB (single sign-on), authorize that too.\n',
    );
    if (!runLive('gh', ['auth', 'login', '--hostname', GH_HOST, '--git-protocol', 'https', '--web', '--scopes', 'read:packages'])) {
      fail('The GitHub login didn\'t finish. Run npm run login-preview again to retry.');
    }
    account = ghAccount();
    if (!account) fail('gh says it\'s logged in, but GitHub doesn\'t accept its token. Run npm run login-preview again.');
  }
  log(`GitHub CLI: logged in as ${account.login}.`);
  if (!canReadPackages(account.scopes)) {
    if (envTokenNote()) fail(`gh's token can't read packages.${envTokenNote()}`);
    log('\nIts token can\'t read packages yet. Adding the read:packages scope: gh opens your browser to approve it.\n');
    if (!runLive('gh', ['auth', 'refresh', '--hostname', GH_HOST, '--scopes', 'read:packages'])) {
      fail('Adding the scope didn\'t finish. Run npm run login-preview again to retry.');
    }
    account = ghAccount();
    if (!account || !canReadPackages(account.scopes)) fail('gh\'s token still can\'t read packages. Run npm run login-preview again.');
  }

  // The preview's package itself: this is where EnterpriseDB's SSO shows.
  const access = checkPackageAccess();
  if (access.why === 'sso') {
    fail(
      'EnterpriseDB uses single sign-on, and gh\'s token isn\'t authorized for it yet.\n' +
        (access.ssoUrl
          ? `Open this link, sign in, and authorize it:\n\n  ${access.ssoUrl}\n\n`
          : 'Authorize it at https://github.com/settings/applications (Authorized OAuth Apps > GitHub CLI >\n' +
            'Organization access > EnterpriseDB).\n\n') +
        'Then run npm run login-preview again.',
    );
  }
  if (access.why === 'not-found') {
    warn(
      `GitHub doesn't show ${account.login} the preview image (${PACKAGE_ORG}/${PACKAGE_NAME}). Your account may not have\n` +
        'access to it yet: ask in the docs team channel. Continuing with the Docker login anyway.',
    );
  } else if (access.why) {
    warn(`Couldn't check access to the preview image${access.detail ? `: ${access.detail}` : ''}. Continuing with the Docker login anyway.`);
  }

  // 2. docker login, with gh's token on stdin.
  checkDocker();
  const token = gh(['auth', 'token', '--hostname', GH_HOST]);
  const secret = token.out.trim();
  if (!token.ok || !secret) fail('gh didn\'t give a token (gh auth token). Run npm run login-preview again.');
  const r = spawnSync('docker', ['login', REGISTRY, '--username', account.login, '--password-stdin'], {
    cwd: ROOT,
    input: `${secret}\n`,
    stdio: ['pipe', 'inherit', 'pipe'],
    encoding: 'utf8',
  });
  if (r.error?.code === 'ENOENT') fail(`docker isn't installed, or isn't on your PATH. See ${README}.`);
  // Docker's own messages (a warning about where it stores the login, say);
  // none of them contains the token.
  const err = (r.stderr ?? '').trim();
  if (err) console.error(err);
  if (r.status !== 0) fail(`docker login ${REGISTRY} failed (see above). Run npm run login-preview again, or see ${README}.`);

  // Docker can now read the image: check it, without downloading it.
  if (PACKAGE_ORG) {
    const inspect = run('docker', ['buildx', 'imagetools', 'inspect', IMAGE]);
    if (inspect.ok) log('\nDocker can read the preview image. Start the preview with npm run start.');
    else if (isDenied(inspect.err)) warn(`Docker is logged in to ${REGISTRY}, but can't read ${IMAGE} yet. Your account may not have access to it: ask in the docs team channel.`);
    else log(`\nDocker is logged in to ${REGISTRY}. Start the preview with npm run start.`);
  }
}

async function update() {
  checkDocker();
  if (!PULL) fail('DOCS_PREVIEW_PULL=0 is set: there\'s nothing to pull.');
  log(`Pulling ${IMAGE}...`);
  const r = spawnSync('docker', ['pull', IMAGE], {cwd: ROOT, stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8'});
  if (r.status !== 0) {
    process.stderr.write(r.stderr ?? '');
    fail(isDenied(r.stderr ?? '') ? loginHelp() : 'Couldn\'t pull the newest image (see above).');
  }
  await checkPort();
  log('Restarting the preview on the new image (its caches are kept)...');
  up();
  rememberPort(PORT);
  clearFlag();
  // The replaced image, now unused.
  run('docker', ['image', 'prune', '-f', '--filter', 'label=org.opencontainers.image.source=https://github.com/EnterpriseDB/docs-build-docusaurus']);
  ensureChecker();
  await waitUntilReady();
}

function stop() {
  stopChecker();
  checkDocker();
  if (!runLive('docker', compose('down'))) fail('Couldn\'t stop the preview (see above).');
  log('Stopped. Its caches stay in Docker volumes, so the next start is quicker.');
}

function logs(args) {
  checkDocker();
  if (containerState() === 'running') ensureChecker();
  else log('(The preview isn\'t running: these are its last logs. `npm run start` starts it.)');
  if (fs.existsSync(FLAG)) log('Build tools update available: run npm run update-preview\n');
  runLive('docker', compose('logs', '-f', '--tail', '200', ...args, SERVICE));
}

function status() {
  checkDocker();
  const state = containerState();
  if (state !== 'running') {
    log(`The preview isn't running${state ? ` (${state})` : ''}. \`npm run start\` starts it.`);
    return;
  }
  ensureChecker();
  const published = publishedPort();
  if (published) usePort(published);
  const s = readStatus();
  log(`The preview is running at ${URL_BASE}${s ? `: ${s.phase}` : ' (not answering yet)'}`);
  if (s?.buildSha) log(`Build tools: ${s.buildSha}`);
  for (const server of s?.servers ?? []) log(`  server: ${server.build} (${server.state}${server.rss ? `, ${(server.rss / 1024 ** 3).toFixed(1)} GB` : ''})`);
  if (fs.existsSync(FLAG)) log('Build tools update available: run npm run update-preview');
}

const USAGE = `Usage: node scripts/preview/preview.mjs <start|stop|logs|update|status|login|check-update> [--port N]
(npm run start | stop | logs | update-preview | login-preview; npm run start -- --port 3001 for another port)`;

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  usePort(choosePort(rest).port);
  switch (cmd) {
    case 'start':
      return start();
    case 'stop':
      return stop();
    case 'logs':
      return logs(rest);
    case 'update':
      return update();
    case 'status':
      return status();
    case 'login':
      return login();
    case 'check-update': {
      checkDocker();
      const v = checkForUpdate();
      log(v.result === 'update' ? 'Build tools update available: run npm run update-preview' : v.result === 'current' ? 'Up to date.' : `Can't tell: ${v.why}.`);
      return;
    }
    case 'watch-updates':
      return watchUpdates();
    default:
      log(USAGE);
      process.exitCode = cmd ? 1 : 0;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    if (e instanceof Fatal) {
      console.error(`\n${e.message}\n`);
      process.exitCode = 1;
    } else {
      throw e;
    }
  });
}
