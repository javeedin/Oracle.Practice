/*
 * Oracle Practice's menu (webApps/practice/resources/js/nav.js): its groups — Practice, Delivery, Knowledge — and their
 * screens, each opening a page that exists; the records that open in tabs of their own (a project, an article); the
 * search box's screen matches; the Dashboard first.
 *
 * Run:  node tests/nav.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const H = require('./_harness');

const T = H.makeAsserter();
const N = H.amd('resources/js/nav');
const flowPages = (flow) => { try { return Object.keys(H.readJson(path.join(H.APP, 'flows', flow, flow + '-flow.json')).pages || {}); } catch (e) { return []; } };
const exists = (route) => flowPages(route.flow).indexOf(route.page) !== -1;
const iconsUsedByBuildRite = ['chart-bar', 'folder', 'clipboard-list', 'check-circle', 'book']; // icons known to Oracle's icon font

T.section('the groups and their screens');
T.eq('three groups, in order', N.GROUPS.map((g) => g.label).join(' | '), 'Practice | Delivery | Knowledge');
T.eq('Practice', N.GROUPS[0].items.map((i) => i.label).join(', '), 'Dashboard, Projects');
T.eq('Delivery', N.GROUPS[1].items.map((i) => i.label).join(', '), 'Setup tracker, UAT tracker');
T.eq('Knowledge', N.GROUPS[2].items.map((i) => i.label).join(', '), 'Knowledge base');
const items = N.GROUPS.reduce((a, g) => a.concat(g.items), []);
T.check('every item: an id, an icon, keywords, and a page that exists in its flow', items.every((i) => i.id && /^oj-ux-ico-/.test(i.icon) && i.keywords && exists(i.route)),
  items.filter((i) => !exists(i.route)).map((i) => i.id).join());
T.check('…its icon one of the icon font\'s (as Build.Rite uses them)', items.every((i) => iconsUsedByBuildRite.indexOf(i.icon.replace('oj-ux-ico-', '')) !== -1));
T.check('…each id once; item() finds it; its group named on it', new Set(items.map((i) => i.id)).size === items.length && items.every((i) => N.item(i.id) === i && N.GROUPS.some((g) => g.key === i.group)));
T.check('every item shown; nothing unknown', items.every((i) => N.itemVisible(i)) && !N.itemVisible(null) && !N.itemVisible({ id: 'nope' }));
T.check('the product: Oracle Practice, opening on the Dashboard', N.product.name === 'Oracle Practice' && N.product.home === 'dashboard' && !!N.item('dashboard'));
T.check('a screen\'s tab opens its page (routeOf)', JSON.stringify(N.routeOf(N.item('kb'))) === JSON.stringify({ flow: 'practice', page: 'kb', params: {} }) && N.routeOf(null) === null);

T.section('records: a project, an article, in a tab of their own');
const R = N.RECORDS;
T.eq('the records', Object.keys(R).sort().join(), 'article,project');
T.check('each record opens a page that exists, under a menu item', Object.keys(R).every((k) => exists(R[k]) && !!N.item(R[k].navId)));
T.eq('a project: keyed by its id, titled by its name (else Project)', R.project.key({ id: 'gulf-scm', name: 'Gulf' }) + ' / ' + R.project.title({ id: 'gulf-scm', name: 'Gulf' }) + ' / ' + R.project.title({}), 'gulf-scm / Gulf / Project');
T.eq('an article: keyed by its id, titled by its title, under the Knowledge base', R.article.key({ id: 'mra-gotchas' }) + ' / ' + R.article.title({ title: 'MRA' }) + ' / ' + R.article.navId, 'mra-gotchas / MRA / kb');
T.check('a record with no key opens nothing', R.project.key({}) === '' && R.article.key(null) === '');

T.section('the search box (screens)');
const s1 = N.search('uat');
T.check('a word: the screens it names first', s1[0].id === 'uat' && s1[0].group === 'Delivery', JSON.stringify(s1.map((x) => x.id)));
T.check('…by keywords too (lessons → the knowledge base), case does not matter', N.search('LESSONS')[0].id === 'kb' && N.search('Setup')[0].id === 'setups');
T.check('a word in no screen: none; nothing typed: none', N.search('zzzz').length === 0 && N.search('  ').length === 0);
T.check('nothing of Build.Rite\'s own screens is left in the menu', ['jira', 'bip', 'fusion sql', 'code fix', 'standup'].every((w) => N.search(w).length === 0));
T.check('no Build.Rite key left in the module', !/buildrite|Build\.Rite's menu:/.test(fs.readFileSync(path.join(H.APP, 'resources', 'js', 'nav.js'), 'utf8').replace(/\(Build\.Rite's nav\.js\)/, '')));
T.report();
