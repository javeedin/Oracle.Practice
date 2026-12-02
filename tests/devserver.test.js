/*
 * The local server (server/devserver.js, after Build.Rite's desktop/lib/devserver.js): the app-flow placeholder filled,
 * who you are (/_currentuser: PRACTICE_USER, else git, else a guest), the service catalog beside the app, a path
 * without an extension answered with index.html (router strategy "path"), nothing outside the app served, and nothing
 * served before a build. Runs against a made-up build in a temporary folder: no npm run build needed.
 *
 * Run:  node tests/devserver.test.js
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const H = require('./_harness');
const DS = require(path.join(H.ROOT, 'server', 'devserver.js'));

const T = H.makeAsserter();

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, type: res.headers['content-type'] || '', body }));
    }).on('error', reject);
  });
}

(async () => {
  T.section('pure parts');
  T.eq('the user profile placeholder → /_currentuser', DS.fillAppFlow('{"u":"%{env.userProfileUrl}%","o":"%{env.oauthUserProfileUrl}%"}'), '{"u":"/_currentuser","o":""}');
  const u = DS.currentUser({ username: 'Priya Raman', email: 'p@example.com' });
  T.check('a user: not anonymous (VB takes a user only when isAnonymous is exactly false)', u.isAnonymous === false && u.userName === 'Priya Raman' && u.email === 'p@example.com');
  T.check('nobody: anonymous', DS.currentUser({}).isAnonymous === true);
  const git = (k) => ({ 'user.name': 'Git Name', 'user.email': 'g@example.com' }[k] || '');
  T.eq('PRACTICE_USER first', DS.identityFromEnv({ PRACTICE_USER: 'Env Name' }, git).username, 'Env Name');
  T.check('else your git name and email', DS.identityFromEnv({}, git).username === 'Git Name' && DS.identityFromEnv({}, git).email === 'g@example.com');
  T.check('else nobody', !DS.identityFromEnv({}, () => '').username);
  const root = path.join(os.tmpdir(), 'op-root');
  T.eq('a path climbing out of the app stays inside it', DS.safeFile(root, '/../../etc/passwd'), path.join(root, 'etc', 'passwd'));
  T.eq('…an undecodable one is refused', DS.safeFile(root, '/%E0%A4%A'), null);
  T.check('this PC only', DS.isLoopback('127.0.0.1') && DS.isLoopback('::1') && DS.isLoopback('::ffff:127.0.0.1') && !DS.isLoopback('10.0.0.4'));

  T.section('serving a build');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'op-build-'));
  T.check('not built: nothing served, said in words', await DS.createDevServer({ buildDir: tmp }).then(() => false, (e) => /not built: npm run build/.test(e.message)));
  const web = path.join(tmp, 'processed', 'webApps', 'practice');
  fs.mkdirSync(path.join(web, 'version_1'), { recursive: true });
  fs.mkdirSync(path.join(tmp, 'processed', 'services'), { recursive: true });
  fs.writeFileSync(path.join(web, 'index.html'), '<html>practice</html>');
  fs.writeFileSync(path.join(web, 'version_1', 'app-flow.json'), '{"userConfig":{"url":"%{env.userProfileUrl}%"}}');
  fs.writeFileSync(path.join(web, 'version_1', 'app-flow.js'), 'define([],()=>{})');
  fs.writeFileSync(path.join(tmp, 'processed', 'services', 'catalog.json'), '{"backends":{"x":{}}}');
  fs.writeFileSync(path.join(tmp, 'secret.txt'), 'no');
  T.check('built: isBuilt', DS.isBuilt(tmp, 'practice'));
  const logs = [];
  const srv = await DS.createDevServer({ buildDir: tmp, port: 0, getIdentity: () => ({ username: 'Priya Raman' }), onLog: (l) => logs.push(l) });
  try {
    T.check('it says where it serves', /^http:\/\/localhost:\d+$/.test(srv.url) && logs.some((l) => l.indexOf(srv.url) !== -1));
    const home = await get(srv.url + '/');
    T.check('/ → index.html', home.status === 200 && home.body === '<html>practice</html>' && /text\/html/.test(home.type));
    const deep = await get(srv.url + '/shell/practice/dashboard');
    T.check('a page path (no extension) → index.html', deep.status === 200 && deep.body === '<html>practice</html>');
    const flow = await get(srv.url + '/version_1/app-flow.json');
    T.check('app-flow.json with its placeholder filled', flow.status === 200 && JSON.parse(flow.body).userConfig.url === '/_currentuser');
    const js = await get(srv.url + '/version_1/app-flow.js');
    T.check('a script as JavaScript', js.status === 200 && /text\/javascript/.test(js.type));
    const me = JSON.parse((await get(srv.url + '/_currentuser')).body);
    T.check('/_currentuser: you', me.isAnonymous === false && me.fullName === 'Priya Raman');
    const cat = await get(srv.url + '/version_1/services/catalog.json');
    T.check('the service catalog beside the app', cat.status === 200 && JSON.parse(cat.body).backends.x !== undefined);
    T.eq('a missing file with an extension: 404', (await get(srv.url + '/version_1/nope.js')).status, 404);
    T.eq('nothing outside the app', (await get(srv.url + '/../secret.txt')).status, 404);
    const esc = await get(srv.url + '/%2e%2e/%2e%2e/secret.txt');
    T.check('…not even escaped', esc.status === 404 || esc.body !== 'no');
  } finally {
    await srv.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  T.report();
})().catch((err) => { console.error(err); process.exitCode = 1; });
