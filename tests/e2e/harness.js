'use strict';
/*
 * Browser runs of Oracle Practice (after Build.Rite's tests/e2e/harness.js): serves the build
 * (build/processed/webApps/practice — run `npm run build` first) on the local server, opens Chromium with Playwright,
 * and records what goes wrong in the page.
 *
 *   const E = require('./harness');
 *   const env = await E.start({ port: 19200 });
 *   await env.open('/?open=kb');
 *   env.errors        // console errors and warnings, and page errors (VB's routine warnings left out)
 *   await env.shot('kb.png')
 *   await env.close()
 *
 * Not part of `npm test` (needs a build and Chromium): `npm run test:e2e`, or one `node tests/e2e/<file>.e2e.js`.
 */
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..', '..');
const DS = require(path.join(ROOT, 'server', 'devserver.js'));
const QUIET = /not fully qualified|Skip URL mapping/;

/**
 * @param {Object} o
 * @param {number} o.port       the local server's port (give each script its own)
 * @param {string} [o.username] who you are (/_currentuser; default Priya Raman)
 * @param {number} [o.width]    viewport width (default 1440)
 * @param {number} [o.height]   viewport height (default 1000)
 */
async function start(o) {
  const buildDir = path.join(ROOT, 'build');
  if (!DS.isBuilt(buildDir, 'practice')) throw new Error('Oracle Practice is not built: npm run build');
  const identity = { username: o.username || 'Priya Raman', email: 'priya.raman@example.com' };
  const server = await DS.createDevServer({ buildDir, port: o.port, getIdentity: () => identity });
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: o.width || 1440, height: o.height || 1000 } });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !QUIET.test(m.text())) errors.push(`${m.type()}: ${m.text()}`.slice(0, 400)); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`.slice(0, 400)));
  page.on('dialog', (d) => d.accept()); // confirm() — Reset — accepted, as a user would
  const out = path.join(__dirname, 'shots');
  fs.mkdirSync(out, { recursive: true });

  return {
    page, errors, url: server.url,
    /** Opens a path ('/', '/?open=kb') and waits for the shell (its menu) and the first screen. */
    async open(p) {
      await page.goto(server.url + (p || '/'), { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('.nx-nav-item', { state: 'attached', timeout: 60000 });
      await page.waitForSelector('.nx-tab', { timeout: 30000 });
      await page.waitForTimeout(800);
    },
    /** The text of the visible tab's page. */
    async text(sel) { return (await page.textContent(sel)) || ''; },
    /** A screenshot into tests/e2e/shots. */
    async shot(name) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(out, name) }); },
    async close() { await browser.close(); await server.close(); },
  };
}

/** A small asserter for the e2e scripts (as tests/_harness.js, kept here so a script runs on its own). */
function asserter() {
  const H = require(path.join(ROOT, 'tests', '_harness.js'));
  return H.makeAsserter();
}

module.exports = { start, asserter };
