/*
 * Oracle Practice's model (webApps/practice/resources/js/practiceModel.js) on the shipped portfolio: the figures the
 * prototype showed (setup %, UAT pass rate, open risks, the dashboard's KPIs), the health signal, the lessons that find
 * you (related articles), Needs attention, a project's sections, the trackers, the knowledge base, the search box, and
 * status changes kept on this PC (applyEdits / editCount / changed). A fixed "now" keeps it stable: 2 Dec 2026.
 *
 * Run:  node tests/model.test.js
 */
'use strict';

const H = require('./_harness');

const T = H.makeAsserter();
const M = H.amd('resources/js/practiceModel');
const NOW = Date.UTC(2026, 11, 2);
const pf = H.portfolio();
const P = (id) => M.project(pf, id);
const gulf = P('gulf-scm');
const meridian = P('meridian-hcm');
const equip = P('equiprite');

T.section('the shipped portfolio');
T.eq('three projects, thirteen modules, eleven articles', pf.projects.length + '/' + Object.keys(pf.modules).length + '/' + pf.kb.length, '3/13/11');
const ids = [];
pf.projects.forEach((p) => ['setups', 'uat', 'raid', 'flows'].forEach((k) => (p[k] || []).forEach((it) => ids.push(p.id + ':' + k + ':' + it.id))));
T.check('every item has an id, unique within its project and kind (status changes are kept against it)', ids.every((x) => !/undefined/.test(x)) && new Set(ids).size === ids.length);
T.check('every item\'s module is a known one', pf.projects.every((p) => (p.setups.concat(p.uat)).every((it) => !!pf.modules[it.m]) && p.modules.every((m) => !!pf.modules[m[0]])));
T.check('every article: a module, a category, tags and a body', pf.kb.every((a) => pf.modules[a.module] && a.cat && a.tags.length && a.body.length));

T.section('a project\'s figures (as the prototype worked them out)');
T.eq('setup complete: done tasks over all', [M.setupPct(gulf), M.setupPct(meridian), M.setupPct(equip)].join(), '36,40,0');
T.eq('UAT pass rate: passes over the scripts run (not run left out)', [M.uatPct(gulf), M.uatPct(meridian), M.uatPct(equip)].join(), '67,100,0');
T.eq('open risks & issues (risks and issues still open; actions and decisions not counted)', [M.openRisks(gulf), M.openRisks(meridian), M.openRisks(equip)].join(), '2,1,2');
const k = M.kpis(pf);
T.eq('the dashboard\'s figures', k.map((x) => x.label + ' ' + x.value).join(' | '), 'Active projects 3 | Avg setup complete 25% | UAT pass rate 71% | Open risks & issues 5');
T.eq('…in their tones (75/50, 80/60, 0/3)', k.map((x) => x.tone).join(), 'accent,red,amber,red');
T.eq('…each opening what it summarises', k.map((x) => x.key).join(), 'projects,setups,uat,attention');
T.eq('the cards by health: at risk first', M.byHealth(pf.projects).map((p) => p.id).join(), 'equiprite,gulf-scm,meridian-hcm');
const c = M.card(gulf, NOW);
T.check('a card: its name, RAG, go-live written out, figures and signal', c.rag === 'amber' && c.ragLabel === 'Watch' && c.goLive === '15 Mar 2027' && c.setup === 36 && c.uat === 67 && c.open === 2 && /op-pcard--amber/.test(c.cls));

T.section('the health signal: what the figures say, beside what is declared');
const sg = M.signals(gulf, NOW);
T.check('Gulf Rentals, declared watch: two high risks, one overdue, a blocked setup, UAT 67% → at risk', sg.rag === 'red' && sg.score === 7 && sg.differs && sg.worse, JSON.stringify(sg));
T.eq('…in words', sg.text, 'Signals say at risk, declared watch');
T.eq('…with its reasons', sg.reasons.join(' | '), '2 high-severity risks or issues open | 1 RAID item past due | 1 setup task blocked | UAT pass rate 67%');
T.check('…and the warning icon', sg.icon === 'oj-ux-ico-warning');
const sm = M.signals(meridian, NOW);
T.check('Meridian, declared on track, one medium risk: the signals agree', sm.rag === 'green' && !sm.differs && sm.text === 'Signals agree: on track' && sm.icon === 'oj-ux-ico-check-circle');
T.check('EquipRite, declared at risk: the signals agree', M.signals(equip, NOW).rag === 'red' && !M.signals(equip, NOW).differs);
const better = JSON.parse(JSON.stringify(equip));
better.raid.forEach((r) => { r.st = 'closed'; });
const sb = M.signals(better, NOW);
T.check('every risk closed: the signals say on track, better than declared (the information icon)', sb.rag === 'green' && sb.differs && !sb.worse && sb.icon === 'oj-ux-ico-information');
const near = JSON.parse(JSON.stringify(meridian));
near.goLive = '2027-01-15';
T.check('go-live within 90 days with setup under 80% counts 2', M.signals(near, NOW).reasons.some((r) => /^go-live in 44 days with setup at 40%$/.test(r)) && M.signals(near, NOW).rag === 'amber');

T.section('lessons that find you');
T.eq('the words worth matching (four letters and more, no stop words)', M.words('Create sales order to ship confirm').join(), 'sales,order,ship,confirm');
const r2 = M.related(pf, gulf.raid[1]);
T.eq('"Credit check not firing on submit" → the credit check article first', r2[0] && r2[0].id, 'credit-check-om');
T.check('…a word met in passing is not a lesson (MRA mentions credit notes)', !r2.some((a) => a.id === 'mra-gotchas'), JSON.stringify(r2));
T.eq('"OM go-live at risk — orchestration rework" → reworking orchestration', (M.related(pf, gulf.raid[0])[0] || {}).id, 'om-orchestration-rework');
T.eq('"Legacy payroll data quality for migration" → payroll migration checks', (M.related(pf, meridian.raid[0])[0] || {}).id, 'payroll-migration-quality');
T.check('"Apply & release credit hold" (blocked script) → credit check', (M.related(pf, gulf.uat[3])[0] || {}).id === 'credit-check-om');
T.check('nothing in the KB on EquipRite\'s design sign-off: no lesson made up', M.related(pf, equip.raid[0]).length === 0);
T.check('a module alone is not a lesson', M.related(pf, { title: 'zzzz', m: 'OM' }).length === 0);
const les = M.lessons(pf, gulf);
T.eq('a project\'s lessons, each once, with what they are for', les.map((l) => l.id + ' ' + l.forText).join(' | '), 'om-orchestration-rework for R-01, UAT-103 | credit-check-om for R-02, UAT-103, UAT-104');

T.section('needs attention');
const att = M.attention(pf, NOW);
T.eq('the open risks and issues, most severe first, soonest due next', att.map((a) => a.project + '/' + a.id).join(), 'gulf-scm/R-02,equiprite/R-01,equiprite/R-02,gulf-scm/R-01,meridian-hcm/R-01');
T.check('…how late an overdue one is', att[0].late && att[0].when === '12 days late' && att[0].due === '20 Nov 2026');
T.check('…not yet due: when', att[2].when === 'in 6 days' && !att[2].late);
T.check('…with its lesson', att[0].helpText === 'Credit check and credit holds in Order Management' && att[1].help.length === 0);
T.eq('at most the limit', M.attention(pf, NOW, 2).length, 2);

T.section('a project\'s sections');
T.eq('the sections with their counts', M.sections(gulf).map((s) => s.key + (s.count ? '(' + s.count + ')' : '')).join(), 'overview,setups(11),flows(5),uat(8),raid(4)');
T.check('an unknown section is the overview', M.section('nope') === 'overview' && M.section('uat') === 'uat' && M.section('') === 'overview');
const ov = M.overview(pf, gulf, NOW);
T.eq('the overview\'s figures', ov.kpis.map((x) => x.value).join(), '72%,36%,67%,2');
T.check('…its modules named, in tones (80/50)', ov.modules[0].name === 'General Ledger' && ov.modules[0].tone === 'green' && ov.modules.filter((m) => m.code === 'LC')[0].tone === 'amber');
T.eq('…its milestones', ov.milestones.map((m) => m.name + (m.done ? '✓' : '')).join(), 'CRP1✓,CRP2✓,SIT✓,UAT,Go-live');
const sgp = M.setupGroups(pf, gulf);
T.eq('setups by module, in the order met, each with its count', sgp.map((g) => g.m + ' ' + g.count).join(' | '), 'INV 2/3 done | PO 1/2 done | OM 0/3 done | COST 1/2 done | LC 0/1 done');
T.check('…each task in its words and tone', sgp[2].items[2].label === 'Blocked' && sgp[2].items[2].tone === 'red');
T.eq('UAT summary', M.uatSummary(gulf).text, '67% · 4 pass / 1 fail / 1 blocked / 2 not run');
const uat = M.uatRows(pf, gulf);
T.check('a failing script carries its lesson; a passing one none', uat[2].st === 'fail' && uat[2].help.length === 1 && uat[0].help.length === 0);
const raid = M.raidRows(pf, gulf, NOW);
T.check('RAID: overdue marked, open risks with their lesson, closed decisions without', raid[1].late && raid[1].help.length === 1 && !raid[2].late && raid[2].help.length === 0 && raid[0].sevLabel === 'High');
T.eq('flows in their words', M.flows(gulf).map((f) => f.label).join(), 'Approved,In review,Approved,Draft,Draft');

T.section('the trackers');
T.eq('setups by project, by health', M.rollupSetups(pf).map((r) => r.id + ' ' + r.pct).join(), 'equiprite 0,gulf-scm 36,meridian-hcm 40');
T.check('…a blocked task said', /1 blocked$/.test(M.rollupSetups(pf)[1].sub));
const ru = M.rollupUat(pf);
T.check('UAT by project: none run is "—", not 0%', ru[0].pctText === '—' && ru[0].sub === 'No UAT scripts yet' && ru[1].pctText === '67%' && ru[2].pctText === '100%');
T.eq('failing and blocked scripts across the practice', M.failing(pf).map((f) => f.id + ' ' + f.label).join(), 'UAT-103 Fail,UAT-104 Blocked');
const heat = M.moduleHeat(pf);
T.eq('the modules across the practice, weakest first', heat.slice(0, 3).map((h) => h.code + ' ' + h.pct).join(), 'COST 45,OM 47,PAY 48');
T.check('…each over the projects that have it', heat.filter((h) => h.code === 'GL')[0].projects === 2 && heat.filter((h) => h.code === 'GL')[0].pct === 78);

T.section('the knowledge base');
const cats = M.kbCats(pf, 'SQL');
T.eq('categories with counts, All first', cats.map((x) => x.key + ' ' + x.count).join(), 'All 11,Concept 2,Known issue 3,How-to 4,Decision 1,SQL 1');
T.check('…the one chosen marked', cats.filter((x) => x.on).map((x) => x.key).join() === 'SQL');
T.eq('filtered by category', M.kbList(pf, 'Decision', '').map((a) => a.id).join(), 'dec-single-master');
T.eq('every word typed must be found (title, tags, module, text)', M.kbList(pf, 'All', 'fbdi bank').map((a) => a.id).join(), 'fbdi-journal');
T.check('a card: its excerpt and who wrote it, when', M.kbList(pf, 'SQL', '')[0].meta === 'Lena · updated 30 Oct 2026' && /^Events that are not accounted/.test(M.kbList(pf, 'SQL', '')[0].excerpt));
const art = M.article(pf, 'sql-unaccounted-ar');
T.eq('an article\'s blocks', M.blocks(art).map((b) => b.type).join(), 'p,code,p');
T.check('…a list\'s items keyed', M.blocks(M.article(pf, 'reval-cost'))[1].items.length === 4 && M.blocks(M.article(pf, 'reval-cost'))[1].items[0].key === '1-0');
T.eq('where it applies: projects with its module in scope', M.usedOn(pf, M.article(pf, 'credit-check-om')).map((p) => p.id).join(), 'gulf-scm,equiprite');
T.eq('…SCM Common applies to every SCM project', M.usedOn(pf, M.article(pf, 'bu-functions')).map((p) => p.id).join(), 'gulf-scm,equiprite');
T.eq('where the practice has hit it', M.seenIn(pf, M.article(pf, 'credit-check-om')).map((s) => s.ref).join(), 'R-02,UAT-103,UAT-104');
T.check('see also: shared tags or module', M.seeAlso(pf, M.article(pf, 'item-vs-inv-org'))[0].id === 'dec-single-master');

T.section('the search box');
const s = M.search(pf, 'credit');
T.eq('groups in order, every word found', s.map((g) => g.group + ' ' + g.count).join(), 'UAT 1,Knowledge base 1');
T.check('a UAT script opens its project on UAT', s[0].items[0].open.record === 'project' && s[0].items[0].open.params.tab === 'uat');
T.check('an article opens its tab', s[1].items[0].open.record === 'article' && s[1].items[0].open.params.id === 'credit-check-om');
T.eq('two words narrow it', M.search(pf, 'inventory gulf').map((g) => g.group).join(), 'Setups,Flows,UAT');
T.check('at most per group; the count still says all', M.search(pf, 'a', 2).every((g) => g.items.length <= 2) && M.search(pf, 'a', 2).some((g) => g.count > 2));
T.check('nothing typed: nothing', M.search(pf, '   ').length === 0 && M.search(null, 'x').length === 0);

T.section('status changes kept on this PC');
const key = M.editKey('setups', 'gulf-scm', 'ST-08');
T.eq('the key', key, 'setups:gulf-scm:ST-08');
const edits = {}; edits[key] = 'done'; edits[M.editKey('uat', 'gulf-scm', 'UAT-103')] = 'pass'; edits[M.editKey('raid', 'gulf-scm', 'R-02')] = 'closed';
edits[M.editKey('uat', 'gulf-scm', 'UAT-999')] = 'pass'; edits[M.editKey('setups', 'gulf-scm', 'ST-01')] = 'nonsense'; edits[M.editKey('setups', 'gulf-scm', 'ST-02')] = 'done';
const after = M.applyEdits(pf, edits);
const g2 = M.project(after, 'gulf-scm');
T.check('applied to a copy: the shipped portfolio untouched', gulf.setups[7].st === 'blocked' && g2.setups[7].st === 'done');
T.check('…a script passed, an issue closed', g2.uat[2].st === 'pass' && g2.raid[1].st === 'closed');
T.check('…an unknown item or status left out', g2.setups[0].st === 'done' && !g2.uat.some((u) => u.id === 'UAT-999'));
T.eq('how many still apply and differ (ST-02 is already done)', M.editCount(pf, edits), 3);
T.eq('what each changed item was', JSON.stringify(M.changed(pf, edits)), JSON.stringify({ 'setups:gulf-scm:ST-08': 'blocked', 'uat:gulf-scm:UAT-103': 'fail', 'raid:gulf-scm:R-02': 'open' }));
T.check('the figures follow: setup 45%, UAT 83%, one risk open', M.setupPct(g2) === 45 && M.uatPct(g2) === 83 && M.openRisks(g2) === 1);
T.check('…and the signal: no longer at risk', M.signals(g2, NOW).rag === 'amber' && !M.signals(g2, NOW).differs);
T.report();
