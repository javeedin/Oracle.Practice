'use strict';
/*
 * Oracle Practice in Chromium, against its build: the shell and the dashboard; a lesson opening its article; a project's
 * tab, its sections and a status changed in place — with the dashboard, the trackers and the menu, alive in their own
 * tabs, following at once; Reset; the search box opening a project on the right section; a deep link; the tabs kept
 * across a reload; the projects' and knowledge base's filters; your colours. No console error throughout.
 *
 * Run:  npm run build && node tests/e2e/practice.e2e.js
 */
const E = require('./harness');

const T = E.asserter();

(async () => {
  const env = await E.start({ port: 19210 });
  const { page } = env;
  const vis = (sel) => page.locator(sel + ':visible').first();
  const txt = async (sel) => ((await vis(sel).textContent()) || '').replace(/\s+/g, ' ').trim();
  const all = async (sel) => (await page.locator(sel + ':visible').allTextContents()).map((s) => s.replace(/\s+/g, ' ').trim());
  const tab = async () => txt('.nx-tab--on .nx-tab-title');
  const tabs = async () => (await page.locator('.nx-tab-title').allTextContents()).map((s) => s.trim());
  try {
    T.section('the shell and the dashboard');
    await env.open('/');
    await vis('#opKpis .nx-kpi').waitFor();
    T.check('one tab, the Dashboard, pinned (no close button)', (await tabs()).join() === 'Dashboard' && (await page.locator('.nx-tab--pinned').count()) === 1);
    T.eq('the figures', (await all('#opKpis .nx-kpi-value')).join(' | '), '3 | 25% | 71% | 5');
    T.eq('the projects by health', (await page.locator('#opDashCards .op-pcard:visible').evaluateAll((els) => els.map((e) => e.id))).join(), 'opCard-equiprite,opCard-gulf-scm,opCard-meridian-hcm');
    T.check('Gulf Rentals\' health signal disagrees with its RAG', /Signals say at risk, declared watch/.test(await txt('#opCard-gulf-scm .op-signal')));
    T.check('needs attention: the overdue high issue first, with its lesson', /^Credit check not firing on submit/.test(await txt('#opAttList .op-att .op-row-title')) && /days late/.test(await txt('#opAttList .op-att .op-row-sub'))
      && /Lesson: Credit check and credit holds/.test(await txt('#opAttList .op-lessonlink')));
    T.check('you, in the top bar', /Priya Raman/.test(await txt('#nxUser')));
    T.eq('the menu\'s counts: 3 projects, 11 articles', (await all('.op-nav-count')).join(), '3,11');
    T.eq('the projects under the menu, by health', (await all('#opNavProjects .nx-nav-text')).join(' | '), 'EquipRite — Rental Rebuild | Gulf Rentals — SCM & Finance | Meridian Health — Fusion HCM');
    await env.shot('e2e-dashboard.png');

    T.section('a lesson opens its article, in a tab of its own');
    await vis('#opAttList .op-lessonlink').click();
    await vis('#opArticle').waitFor();
    T.eq('the article\'s tab', await tab(), 'Credit check and credit holds in Order Management');
    T.eq('where the practice has hit it', (await all('#opSeenIn .op-tag')).join(), 'R-02,UAT-103,UAT-104');

    T.section('a project: its sections, a status changed in place, every tab following');
    await vis('#opNavProjects .nx-nav-item[data-id="gulf-scm"]').click();
    await vis('#opProjectKpis').waitFor();
    T.eq('its tab', await tab(), 'Gulf Rentals — SCM & Finance');
    T.check('the menu marks it', (await page.locator('#opNavProjects .nx-nav-item--on').getAttribute('data-id')) === 'gulf-scm');
    T.eq('its sections with their counts', (await all('#opSections .op-tab')).join(' | '), 'Overview | Setups 11 | Flows 5 | UAT 8 | RAID 4');
    T.check('its health signal, with the reasons', /Signals say at risk, declared watch/.test(await txt('#opSigText')) && (await all('#opSigReasons li')).length === 4);
    T.eq('its lessons', (await all('#opLessons .op-lesson .op-row-title')).join(' | '), 'Reworking orchestration processes safely | Credit check and credit holds in Order Management');
    await vis('#opSec-uat').click();
    await vis('#opUat').waitFor();
    await vis('#opUat select[data-item="UAT-103"]').selectOption('pass');
    await vis('#opEdits').waitFor({ timeout: 10000 });
    T.eq('the top bar says one change is kept on this PC', await txt('#opEdits'), '1 change on this PC');
    T.check('the toast says what changed', /Create sales order to ship confirm: Pass — kept on this computer/.test(await txt('#nxToast')));
    T.check('the script marked as changed here', /changed here \(was Fail\)/.test(await txt('#opUat')));
    T.eq('the pass rate follows', await txt('#opUatSummary .op-barlbl span:last-child'), '83% · 5 pass / 0 fail / 1 blocked / 2 not run');
    await env.shot('e2e-project-uat.png');
    await vis('.nx-tab-btn[data-id="dashboard"]').click();
    await vis('#opKpis').waitFor();
    T.eq('the dashboard, alive in its tab, follows at once', await txt('#opKpi-uat .nx-kpi-value'), '86%');
    await vis('.nx-nav-item[data-nav-id="uat"]').click();
    await vis('#opFailing').waitFor();
    T.eq('the UAT tracker opens with it: one script left failing or blocked', (await all('#opFailing .op-tag--mono')).join(), 'UAT-104');

    T.section('reset');
    await vis('#opEdits').click();
    await vis('#opReset').click();
    await page.waitForSelector('#opEdits', { state: 'detached', timeout: 10000 });
    T.check('the shipped portfolio back: no change kept, said in a toast', (await page.locator('#opEdits').count()) === 0 && /Back to the shipped portfolio: 1 change forgotten/.test(await txt('#nxToast')));
    T.eq('…the tracker follows', (await all('#opFailing .op-tag--mono')).join(), 'UAT-103,UAT-104');

    T.section('the search box');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('ship confirm');
    await vis('#nxResults .nx-result').waitFor();
    T.eq('a UAT script found, under its group', (await all('#nxResults .nx-gs-head-label')).join(), 'UAT');
    await page.keyboard.press('Enter');
    await vis('#opSec-uat.op-tab--on').waitFor({ timeout: 10000 });
    T.eq('Enter opens its project on UAT', await tab(), 'Gulf Rentals — SCM & Finance');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('cost profiles');
    await vis('#nxResults .nx-result').waitFor();
    await page.keyboard.press('Enter');
    await vis('#opSec-setups.op-tab--on').waitFor({ timeout: 10000 });
    T.check('a setup task found moves the open project to Setups', (await tab()) === 'Gulf Rentals — SCM & Finance');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('zzzz');
    await vis('#nxResultsEmpty').waitFor();
    T.check('nothing found: said', /Nothing matches “zzzz”/.test(await txt('#nxResultsEmpty')));
    await page.keyboard.press('Escape');

    T.section('a deep link, and the tabs kept for next time');
    const before = await tabs();
    await env.open('/?open=project&id=meridian-hcm');
    await vis('#opProjectKpis').waitFor();
    await page.waitForTimeout(600);
    T.eq('the project it names opens, its tab named once read', await tab(), 'Meridian Health — Fusion HCM');
    const now = await tabs();
    T.check('the tabs from before are back too', now.length === before.length + 1 && before.every((t) => now.indexOf(t) !== -1), now.join(' | '));
    await env.open('/');
    T.eq('reloaded: the same tabs', (await tabs()).length, before.length + 1);

    T.section('projects: filters');
    await vis('.nx-nav-item[data-nav-id="projects"]').click();
    await vis('#opProjectCards').waitFor();
    await vis('#opChip-differs').click();
    await page.waitForFunction(() => [...document.querySelectorAll('#opProjectCards .op-pcard')].filter((e) => e.offsetParent).length === 1, null, { timeout: 5000 }).catch(() => {});
    T.eq('signals differ: Gulf Rentals', (await page.locator('#opProjectCards .op-pcard:visible').evaluateAll((els) => els.map((e) => e.id))).join(), 'opCard-gulf-scm');
    await vis('#opChip-all').click();
    await vis('#opProjectsText').fill('health');
    await page.waitForTimeout(300);
    T.eq('words: Meridian Health', (await page.locator('#opProjectCards .op-pcard:visible').evaluateAll((els) => els.map((e) => e.id))).join(), 'opCard-meridian-hcm');

    T.section('the knowledge base');
    await vis('.nx-nav-item[data-nav-id="kb"]').click();
    await vis('#opKbGrid').waitFor();
    await vis('#opKbCats .nx-chip[data-key="All"]').click();
    T.eq('every article', await page.locator('#opKbGrid .op-kbcard:visible').count(), 11);
    await vis('#opKbCats .nx-chip[data-key="SQL"]').click();
    T.eq('SQL: one', (await all('#opKbGrid .op-kbcard-title')).join(), 'SQL: find unaccounted AR events');
    await vis('#opKbCats .nx-chip[data-key="All"]').click();
    await vis('#opKbText').fill('payroll');
    await page.waitForTimeout(300);
    T.eq('words narrow it', (await all('#opKbGrid .op-kbcard-title')).join(), 'Payroll migration — data quality checks');
    await vis('#opKb-payroll-migration-quality').click();
    await vis('#opSeenIn').waitFor();
    await vis('#opSeenIn .op-row--click').click();
    await vis('#opSec-raid.op-tab--on').waitFor({ timeout: 10000 });
    T.eq('where it is seen opens that project on its RAID', await tab(), 'Meridian Health — Fusion HCM');

    T.section('your colours');
    await vis('#nxUser').click();
    await vis('#nxThemes .nx-theme[data-theme="forest"]').click();
    T.eq('a theme chosen is shown', await page.evaluate(() => document.documentElement.getAttribute('data-nx-theme')), 'forest');
    await env.open('/');
    T.eq('…and kept on this computer', await page.evaluate(() => document.documentElement.getAttribute('data-nx-theme')), 'forest');

    T.check('no console error throughout', env.errors.length === 0, env.errors.join(' | '));
  } catch (e) {
    T.check('the run finished', false, e.message.split('\n')[0]);
    await env.shot('e2e-failure.png').catch(() => {});
  } finally {
    await env.close();
    T.report();
  }
})();
