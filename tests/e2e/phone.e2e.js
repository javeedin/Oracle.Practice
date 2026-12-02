'use strict';
/*
 * Oracle Practice on a phone (390 px wide): the menu hidden until asked for and sliding over the content, no page
 * wider than the screen on any screen, the project cards one to a row, a project's tab usable (its sections scroll
 * sideways, its grids inside their card).
 *
 * Run:  npm run build && node tests/e2e/phone.e2e.js
 */
const E = require('./harness');

const T = E.asserter();

(async () => {
  const env = await E.start({ port: 19220, width: 390, height: 844 });
  const { page } = env;
  const vis = (sel) => page.locator(sel + ':visible').first();
  const noSideScroll = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  try {
    await env.open('/');
    await vis('#opKpis').waitFor();
    T.check('the menu is off-screen until asked for', await page.evaluate(() => document.getElementById('nxNav').getBoundingClientRect().right <= 1));
    T.check('the dashboard: nothing wider than the screen', await noSideScroll());
    const w = await page.locator('#opDashCards .op-pcard:visible').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)));
    T.check('project cards one to a row', w.length === 3 && w.every((x) => x > 300), JSON.stringify(w));
    await env.shot('e2e-phone-dashboard.png');
    await page.click('#nxNavToggle');
    await page.waitForTimeout(400);
    T.check('the menu button slides it over the content', await page.evaluate(() => document.getElementById('nxNav').getBoundingClientRect().left >= 0));
    await env.shot('e2e-phone-menu.png');
    await vis('#opNavProjects .nx-nav-item[data-id="gulf-scm"]').click();
    await vis('#opProjectKpis').waitFor();
    await page.waitForTimeout(400);
    T.check('a project opened from it closes it again', await page.evaluate(() => document.getElementById('nxNav').getBoundingClientRect().right <= 1));
    T.check('the project\'s tab: nothing wider than the screen', await noSideScroll());
    await vis('#opSec-raid').click();
    await vis('#opRaid').waitFor();
    T.check('its RAID grid scrolls inside its card, not the page', await noSideScroll());
    await env.shot('e2e-phone-raid.png');
    for (const id of ['setups', 'uat', 'kb', 'projects']) {
      await page.click('#nxNavToggle');
      await page.waitForTimeout(300);
      await vis('.nx-nav-item[data-nav-id="' + id + '"]').click();
      await page.waitForTimeout(900);
      T.check(id + ': nothing wider than the screen', await noSideScroll());
    }
    T.check('no console error throughout', env.errors.length === 0, env.errors.join(' | '));
  } catch (e) {
    T.check('the run finished', false, e.message.split('\n')[0]);
    await env.shot('e2e-phone-failure.png').catch(() => {});
  } finally {
    await env.close();
    T.report();
  }
})();
