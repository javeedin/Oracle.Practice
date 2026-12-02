/*
 * The Visual Builder app's wiring (webApps/practice), checked the way VB would only find out at run time: every page
 * has its html, js and json; every chain a listener names exists, and every chain file is used; every $listeners,
 * $variables and $functions the markup uses is declared; every data-act a button sends is handled by its actChain;
 * every module a define() asks for exists; every page module copes with no portfolio yet (the first draw) and with an
 * unknown record; the stylesheets app-flow.json imports exist; and nothing of Build.Rite's own product is left in.
 *
 * Run:  node tests/structure.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const H = require('./_harness');

const T = H.makeAsserter();
const read = (p) => fs.readFileSync(p, 'utf8');
const rel = (p) => path.relative(H.APP, p);

// every page: the shell, and the flow's pages
const flow = H.readJson(path.join(H.APP, 'flows', 'practice', 'practice-flow.json'));
const pages = [{ name: 'shell', base: path.join(H.APP, 'pages', 'shell-page') }].concat(Object.keys(flow.pages).map((k) => ({
  name: k, base: path.join(H.APP, 'flows', 'practice', flow.pages[k].path) })));

T.section('the app');
const appFlow = H.readJson(path.join(H.APP, 'app-flow.json'));
T.check('app-flow.json: the shell first, path routing, no sign-in needed yet', appFlow.defaultPage === 'shell' && appFlow.routerStrategy === 'path' && appFlow.security.access.requiresAuthentication === false);
T.check('…its own stylesheets exist (Build.Rite\'s next.css and next-search.css, practice.css)', appFlow.imports.css.filter((c) => !/^https:/.test(c)).every((c) => fs.existsSync(path.join(H.APP, c))) && appFlow.imports.css.length === 4);
T.eq('the flow: seven pages, the Dashboard first', Object.keys(flow.pages).join() + ' @ ' + flow.defaultPage, 'dashboard,projects,project,setups,uat,kb,article @ dashboard');
T.check('visual-application.json: the Visual Builder version Build.Rite is on (2701)', H.readJson(path.join(H.ROOT, 'visual-application.json'))['source.version'] === '2701');
const pkg = H.readJson(path.join(H.ROOT, 'package.json'));
T.check('package.json builds with Oracle\'s grunt-vb-build 2701, as Build.Rite does', /grunt-vb-build-2701/.test(pkg.devDependencies['@oracle/grunt-vb-build']) && /vb-process-local/.test(pkg.scripts.build));

pages.forEach((pg) => {
  T.section('page: ' + pg.name);
  const files = ['.html', '.js', '.json'].map((x) => pg.base + x);
  T.check('html, js and json are there', files.every((f) => fs.existsSync(f)), files.filter((f) => !fs.existsSync(f)).map(rel).join());
  const json = H.readJson(pg.base + '.json');
  const html = read(pg.base + '.html');
  const js = read(pg.base + '.js');
  const chainsDir = pg.base + '-chains';
  const chainFiles = fs.existsSync(chainsDir) ? fs.readdirSync(chainsDir).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, '')) : [];
  const chainText = chainFiles.map((c) => read(path.join(chainsDir, c + '.js'))).join('\n');
  const listeners = json.eventListeners || {};
  const named = [];
  Object.keys(listeners).forEach((l) => (listeners[l].chains || []).forEach((c) => named.push(c.chain)));
  const called = (chainText.match(/chain:\s*'([A-Za-z]+)'/g) || []).map((m) => m.replace(/chain:\s*'/, '').replace("'", ''));
  T.check('every chain a listener names has its file', named.every((c) => chainFiles.indexOf(c) !== -1), named.filter((c) => chainFiles.indexOf(c) === -1).join());
  T.check('every chain called from another chain has its file', called.every((c) => chainFiles.indexOf(c) !== -1), called.filter((c) => chainFiles.indexOf(c) === -1).join());
  T.check('every chain file is used (by a listener or another chain)', chainFiles.every((c) => named.indexOf(c) !== -1 || called.indexOf(c) !== -1), chainFiles.filter((c) => named.indexOf(c) === -1 && called.indexOf(c) === -1).join());
  T.check('every chain file defines the class it is named after', chainFiles.every((c) => new RegExp('class ' + c + ' extends ActionChain').test(read(path.join(chainsDir, c + '.js')))));
  const usedL = [...new Set((html.match(/\$listeners\.([A-Za-z]+)/g) || []).map((m) => m.split('.')[1]))];
  T.check('every $listeners.x in the markup is declared', usedL.every((l) => !!listeners[l]), usedL.filter((l) => !listeners[l]).join());
  const declaredEvents = Object.keys(json.events || {});
  const domEvents = Object.keys(listeners).filter((l) => l !== 'vbEnter' && declaredEvents.indexOf(l) === -1);
  T.check('every listener is used by the markup or is a declared event', domEvents.every((l) => usedL.indexOf(l) !== -1), domEvents.filter((l) => usedL.indexOf(l) === -1).join());
  const usedV = [...new Set((html.match(/\$variables\.([A-Za-z]+)/g) || []).map((m) => m.split('.')[1]))];
  T.check('every $variables.x in the markup is declared', usedV.every((v) => !!(json.variables || {})[v]), usedV.filter((v) => !(json.variables || {})[v]).join());
  const usedF = [...new Set((html.match(/(?<!application\.)\$functions\.([A-Za-z]+)/g) || []).map((m) => m.split('.')[1]))];
  T.check('every $functions.x in the markup is a method of the page module', usedF.every((f) => new RegExp('\\n\\s+' + f + '\\s*\\(').test(js)), usedF.filter((f) => !new RegExp('\\n\\s+' + f + '\\s*\\(').test(js)).join());
  const appF = [...new Set((html.match(/\$application\.functions\.([A-Za-z]+)/g) || []).map((m) => m.split('.')[2]))];
  const appJs = read(path.join(H.APP, 'app-flow.js'));
  T.check('every $application.functions.x is a method of the app module', appF.every((f) => new RegExp('\\n\\s+' + f + '\\s*\\(').test(appJs)), appF.join());
  if (chainFiles.indexOf('actChain') !== -1) {
    const acts = [...new Set((html.match(/data-act="([a-z]+)"/g) || []).map((m) => m.replace('data-act="', '').replace('"', '')))];
    const act = read(path.join(chainsDir, 'actChain.js'));
    T.check('every data-act a button sends is handled by actChain', acts.every((a) => act.indexOf("'" + a + "'") !== -1), acts.filter((a) => act.indexOf("'" + a + "'") === -1).join());
  }
  const comps = Object.keys((json.imports && json.imports.components) || {});
  const tags = [...new Set((html.match(/<(oj-[a-z-]+)/g) || []).map((m) => m.slice(1)))];
  T.check('every oj- element it draws is imported', tags.every((t) => comps.indexOf(t) !== -1), tags.filter((t) => comps.indexOf(t) === -1).join());
  T.check('an id given twice in the markup: none', (() => { const ids = (html.match(/\sid="([^"]+)"/g) || []).map((m) => m.trim()); return new Set(ids).size === ids.length; })());
});

T.section('modules');
const jsFiles = [];
(function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.js')) jsFiles.push(p); }); })(H.APP);
const missing = [];
jsFiles.forEach((f) => {
  const m = /define\(\s*\[([^\]]*)\]/.exec(read(f));
  if (!m) return;
  (m[1].match(/'([^']+)'/g) || []).map((s) => s.slice(1, -1)).forEach((dep) => {
    if (/^(vb|ojs|oj-c|knockout)\//.test(dep) || dep === 'require') return;
    if (!fs.existsSync(path.join(H.APP, dep + '.js'))) missing.push(rel(f) + ' → ' + dep);
  });
});
T.check('every module a define() asks for exists (' + jsFiles.length + ' files)', missing.length === 0, missing.join('; '));
T.check('every file parses as JavaScript', jsFiles.every((f) => { try { new Function('define', read(f)); return true; } catch (e) { console.log('    ' + rel(f) + ': ' + e.message); return false; } }));

T.section('page modules: no portfolio yet, an unknown record, the real thing');
const pf = H.portfolio();
const stubs = { 'resources/js/shellBus': H.amd('resources/js/shellBus') };
pages.filter((p) => p.name !== 'shell').forEach((pg) => {
  const Page = H.amd(path.relative(H.APP, pg.base), stubs);
  const page = new Page();
  const methods = Object.getOwnPropertyNames(Page.prototype).filter((n) => n !== 'constructor');
  const tries = [[null, ''], [null, 'gulf-scm'], [pf, 'nope'], [pf, 'gulf-scm'], [pf, 'credit-check-om'], [pf, 'All', ''], [pf, 'red', 'gulf']];
  const broke = [];
  methods.forEach((m) => tries.forEach((args) => { try { page[m].apply(null, args); } catch (e) { broke.push(m + '(' + args.map((a) => (a && a.projects ? 'pf' : JSON.stringify(a))).join(',') + '): ' + e.message); } }));
  T.check(pg.name + ': every helper copes (called detached, as a binding may)', broke.length === 0, broke.slice(0, 3).join(' | '));
});

T.section('Build.Rite\'s framework, Oracle Practice\'s product');
const own = jsFiles.concat(pages.map((p) => p.base + '.html')).map((f) => read(f)).join('\n');
T.check('no Build.Rite storage keys, product names or screens left in', !/['"]buildrite[.:]|nx-brand--build|jiraFeed|m365|vbsClient|Fusion sync/.test(own));
T.check('the inherited stylesheet says where it came from', /Inherited from Build\.Rite/.test(read(path.join(H.APP, 'resources', 'css', 'next.css'))));
T.report();
