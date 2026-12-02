/*
 * The tabs (webApps/practice/resources/js/tabs.js, Build.Rite's tab model): every screen and record in a tab of its own,
 * the Dashboard first and pinned, up to twelve (the least recently shown closed first), kept for next time and restored,
 * deep links (?open=kb, ?open=project&id=…), and the switcher's add/remove diff.
 *
 * Run:  node tests/tabs.test.js
 */
'use strict';

const H = require('./_harness');

const T = H.makeAsserter();
const TB = H.amd('resources/js/tabs');

T.section('opening, showing, closing');
const home = TB.forItem('dashboard');
T.check('the Dashboard\'s tab: pinned, on its page', home.pinned && home.flow === 'practice' && home.page === 'dashboard' && home.title === 'Dashboard');
T.check('an unknown screen or record: no tab', TB.forItem('jira') === null && TB.forRecord('jira-sprint', { id: 1 }) === null && TB.forRecord('project', {}) === null);
const proj = TB.forRecord('project', { id: 'gulf-scm', name: 'Gulf Rentals — SCM & Finance', tab: 'uat' });
T.check('a project\'s tab: project:<id>, titled by its name, under Projects, its params kept', proj.id === 'project:gulf-scm' && proj.title === 'Gulf Rentals — SCM & Finance' && proj.navId === 'projects' && proj.params.tab === 'uat' && !proj.pinned);
let st = TB.restore(null);
T.check('nothing kept: the Dashboard alone', st.tabs.length === 1 && st.current === 'dashboard');
st = TB.open(st, TB.forItem('kb'), 1);
st = TB.open(st, proj, 2);
T.eq('a new tab goes right after the current one', st.tabs.map((t) => t.id).join(), 'dashboard,kb,project:gulf-scm');
const again = TB.open(st, TB.forRecord('project', { id: 'gulf-scm', name: 'other' }), 3);
T.check('a record opens once: opened again it is shown', again.tabs.length === 3 && !again.added && again.current === 'project:gulf-scm');
const closed = TB.close(st, 'project:gulf-scm');
T.check('closing the current tab shows its left neighbour (none to its right)', closed.closed && closed.current === 'kb' && closed.tabs.length === 2);
T.check('the Dashboard cannot be closed', !TB.close(st, 'dashboard').closed);
T.eq('close others keeps the Dashboard and the current tab', TB.closeOthers(st, 'project:gulf-scm').tabs.map((t) => t.id).join(), 'dashboard,project:gulf-scm');

T.section('twelve at most');
let many = TB.restore(null);
for (let i = 0; i < 14; i++) many = TB.open(many, TB.forRecord('article', { id: 'a' + i, title: 'A' + i }), 10 + i);
T.check('never more than ' + TB.MAX_TABS + ', the Dashboard kept, the oldest closed first', many.tabs.length === TB.MAX_TABS && many.tabs[0].id === 'dashboard' && !many.tabs.some((t) => t.id === 'article:a0') && many.tabs.some((t) => t.id === 'article:a13'));

T.section('kept for next time, and deep links');
const text = TB.serialize(st);
const back = TB.restore(text);
T.eq('restored in order, on the same tab', back.tabs.map((t) => t.id).join() + ' @ ' + back.current, 'dashboard,kb,project:gulf-scm @ project:gulf-scm');
T.check('…a record keeps its title', back.tabs[2].title === 'Gulf Rentals — SCM & Finance');
const stale = TB.restore(JSON.stringify({ current: 'jira', tabs: [{ id: 'jira' }, { id: 'kb' }, { id: 'jira-sprint:4', params: { id: 4 } }] }));
T.eq('screens the app no longer has are dropped; the Dashboard comes first', stale.tabs.map((t) => t.id).join() + ' @ ' + stale.current, 'dashboard,kb @ dashboard');
T.check('garbage kept: the Dashboard alone', TB.restore('{oops').tabs.length === 1);
T.eq('?open=kb', TB.fromQuery('?open=kb').id, 'kb');
T.eq('?open=project&id=meridian-hcm', TB.fromQuery('?open=project&id=meridian-hcm').id, 'project:meridian-hcm');
T.check('no ?open: nothing', TB.fromQuery('?x=1') === null && TB.fromQuery('') === null);
T.eq('the store key is Oracle Practice\'s own', TB.STORE_KEY, 'practice.tabs');

T.section('the switcher\'s diff');
const d = TB.diff([{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }], [{ id: 'b', title: 'B2' }, { id: 'c', title: 'C' }]);
T.check('added, removed and renamed tabs', d.add.map((x) => x.id).join() === 'c' && d.remove.join() === 'a' && d.update.map((x) => x.id).join() === 'b');
T.check('a switcher item: a router-safe name', TB.switcherItem(proj).name === 'tab_project_gulf_scm');
T.report();
