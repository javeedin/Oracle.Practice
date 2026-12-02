'use strict';

/**
 * Oracle Practice's local server (after Build.Rite's desktop/lib/devserver.js): serves the built Visual Builder app
 * (build/processed/webApps/practice — `npm run build` first) and does the server-side jobs Visual Builder does for it
 * when deployed, so the app runs on a laptop as it would on VBCS:
 *   /_currentuser                  who you are (VB's DefaultSecurityProvider reads it): PRACTICE_USER / PRACTICE_EMAIL,
 *                                  else your git name and email on this PC, else nobody (a guest)
 *   <version>/app-flow.json        the %{env.userProfileUrl}% placeholder the build leaves -> /_currentuser
 *   <version>/services/catalog.json  the application's service catalog (the build writes it to processed/services/;
 *                                  VB reads it next to the web app). Oracle Practice has no backends yet: it is empty.
 *   any path without an extension  the app's index.html (router strategy "path": a reload on a page is not a 404)
 *
 * The app needs no backend: its portfolio ships with it (resources/data/practice.json) and status changes are kept in
 * the browser. Plain Node, no dependencies, no shell. Answers this PC only.
 *
 *   npm start                      serves the last build (PRACTICE_PORT, default 8890)
 *   npm run serve                  builds, then serves
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/** A request from this PC itself (never another device). */
function isLoopback(addr) {
  const a = String(addr || '');
  return a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1' || a.startsWith('127.');
}

/** Fills the placeholders VBCS resolves when it serves app-flow.json. */
function fillAppFlow(text) {
  return String(text)
    .replace(/%\{env\.userProfileUrl\}%/g, '/_currentuser')
    .replace(/%\{env\.oauthUserProfileUrl\}%/g, '');
}

/** What VB's DefaultSecurityProvider reads; it only takes a user when isAnonymous is exactly false. */
function currentUser(identity) {
  const name = identity && identity.username;
  if (!name) return { isAnonymous: true, roles: [], forbiddenPages: {} };
  return {
    isAnonymous: false,
    id: name,
    userName: name,
    fullName: identity.fullName || name,
    email: identity.email || '',
    roles: ['approle.authenticated.user'],
    permissions: [],
    forbiddenPages: {},
  };
}

/** Who you are: PRACTICE_USER / PRACTICE_EMAIL, else your git name and email, else nobody. */
function identityFromEnv(env, git) {
  const ask = git || ((key) => {
    try {
      const r = spawnSync('git', ['config', '--get', key], { cwd: ROOT, encoding: 'utf8', timeout: 3000 });
      return r.status === 0 ? String(r.stdout || '').trim() : '';
    } catch (e) { return ''; }
  });
  const name = (env && env.PRACTICE_USER) || ask('user.name');
  const email = (env && env.PRACTICE_EMAIL) || ask('user.email');
  return name ? { username: name, fullName: name, email: email || '' } : {};
}

/** webRoot-relative file for a URL path, or null when it would leave webRoot. */
function safeFile(webRoot, urlPath) {
  let rel;
  try { rel = decodeURIComponent(urlPath); } catch (e) { return null; }
  const file = path.resolve(webRoot, `.${path.posix.normalize(`/${rel}`)}`);
  return file === webRoot || file.startsWith(webRoot + path.sep) ? file : null;
}

/** Whether the app has been built (its index.html is there). */
function isBuilt(buildDir, webApp) {
  return fs.existsSync(path.join(buildDir, 'processed', 'webApps', webApp || 'practice', 'index.html'));
}

function send(res, status, type, body) {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
  res.end(body);
}

/**
 * Starts the server. Resolves { url, port, server, close() }.
 * @param {Object} o { buildDir, webApp ('practice'), port, getIdentity() -> identity, onLog(line) }
 */
function createDevServer(o) {
  const opts = o || {};
  const buildDir = opts.buildDir || path.join(ROOT, 'build');
  const webApp = opts.webApp || 'practice';
  const webRoot = path.join(buildDir, 'processed', 'webApps', webApp);
  const catalogFile = path.join(buildDir, 'processed', 'services', 'catalog.json');
  const getIdentity = opts.getIdentity || (() => ({}));
  const log = (line) => { if (opts.onLog) opts.onLog(line); };
  if (!isBuilt(buildDir, webApp)) return Promise.reject(new Error(`${webApp} is not built: npm run build`));

  function serveFile(req, res, pathname) {
    const file = safeFile(webRoot, pathname === '/' ? '/index.html' : pathname);
    if (!file) return send(res, 404, 'text/plain; charset=utf-8', 'Not found');
    fs.stat(file, (err, st) => {
      if (err || !st.isFile()) {
        if (!path.extname(pathname)) return serveFile(req, res, '/index.html');
        return send(res, 404, 'text/plain; charset=utf-8', 'Not found');
      }
      const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
      if (/[\\/]version_[^\\/]+[\\/]app-flow\.json$/.test(file)) return send(res, 200, type, fillAppFlow(fs.readFileSync(file, 'utf8')));
      res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
      if (req.method === 'HEAD') return res.end();
      fs.createReadStream(file).pipe(res);
      return undefined;
    });
  }

  const server = http.createServer((req, res) => {
    const u = new URL(String(req.url || '/').replace(/^\/{2,}/, '/'), 'http://local');
    if (!isLoopback(req.socket.remoteAddress)) return send(res, 403, 'text/plain; charset=utf-8', 'Oracle Practice answers this PC only.');
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'text/plain; charset=utf-8', 'Only GET here.');
    if (u.pathname === '/_currentuser') return send(res, 200, 'application/json', JSON.stringify(currentUser(getIdentity())));
    if (/^\/version_[^/]+\/services\/catalog\.json$/.test(u.pathname)) {
      let catalog = '{"backends":{}}';
      try { catalog = fs.readFileSync(catalogFile, 'utf8'); } catch (e) { /* no catalog built: none */ }
      return send(res, 200, 'application/json', catalog);
    }
    return serveFile(req, res, u.pathname);
  });

  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(opts.port || 0, '127.0.0.1', () => {
      const port = server.address().port;
      const url = `http://localhost:${port}`;
      log(`serving ${webRoot} at ${url}`);
      resolve({ url, port, server, close: () => new Promise((r) => server.close(() => r())) });
    });
  });
}

module.exports = { createDevServer, isBuilt, fillAppFlow, currentUser, identityFromEnv, safeFile, isLoopback };

if (require.main === module) {
  const identity = identityFromEnv(process.env);
  createDevServer({
    buildDir: path.join(ROOT, 'build'),
    port: Number(process.env.PRACTICE_PORT) || 8890,
    getIdentity: () => identity,
    onLog: (line) => console.log(line),
  }).then(({ url }) => {
    console.log(`\nOracle Practice is running at ${url}  (Ctrl+C stops it)`);
    console.log(identity.username ? `You are ${identity.username} (set PRACTICE_USER to change it).` : 'You are a guest: set PRACTICE_USER, or your git user.name, to sign your name.');
  }).catch((e) => {
    console.error(`\nserve: ${e.message}\n`);
    process.exit(1);
  });
}
