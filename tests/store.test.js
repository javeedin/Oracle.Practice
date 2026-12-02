/*
 * The portfolio store (webApps/practice/resources/js/practiceStore.js): the shipped portfolio read once (fetch), status
 * changes kept on this PC (localStorage) and applied, every tab told (shellBus 'practice-changed'), a change back to the
 * shipped status forgotten, Reset, and a portfolio that cannot be read said in words — never a throw.
 *
 * Run:  node tests/store.test.js
 */
'use strict';

const fs = require('fs');
const H = require('./_harness');

const T = H.makeAsserter();

function setup(opts) {
  const o = opts || {};
  const storage = H.memoryStorage(o.storage);
  const fetched = [];
  const window = {
    localStorage: storage,
    fetch: (url) => {
      fetched.push(url);
      if (o.fail) return Promise.reject(new Error('offline'));
      const status = o.status || 200;
      const text = status === 200 ? fs.readFileSync(H.DATA, 'utf8') : 'nope';
      return Promise.resolve({ ok: status === 200, status, text: () => Promise.resolve(text) });
    },
  };
  const bus = H.amd('resources/js/shellBus');
  const heard = [];
  bus.on('practice-changed', 'test', (d) => heard.push(d));
  const store = H.amd('resources/js/practiceStore', { 'resources/js/shellBus': bus }, { window });
  return { store, storage, fetched, heard, bus };
}

(async () => {
  T.section('reading the portfolio');
  const a = setup();
  const r1 = await a.store.load('https://host/OraclePractice/version_1/');
  T.check('read from the app\'s resources/data, beside the version folder', r1.ok && a.fetched[0] === 'https://host/OraclePractice/version_1/resources/data/practice.json');
  T.check('…the portfolio, no change yet', r1.body.projects.length === 3 && r1.edits === 0 && JSON.stringify(r1.changed) === '{}');
  await a.store.load('https://host/OraclePractice/version_1/');
  T.eq('read once while the app runs', a.fetched.length, 1);
  T.check('a base without its slash works too', (await setup().store.load('/x')).ok);

  T.section('a status changed, kept, told');
  const s1 = await a.store.setStatus('/x', 'uat', 'gulf-scm', 'UAT-103', 'pass');
  T.check('kept', s1.ok && s1.edits === 1 && JSON.parse(a.storage.getItem('practice:edits'))['uat:gulf-scm:UAT-103'] === 'pass');
  T.check('every tab told what changed', a.heard.length === 1 && a.heard[0].item === 'UAT-103' && a.heard[0].status === 'pass');
  const r2 = await a.store.load('/x');
  T.check('applied when read again, and marked as changed here', M(r2).uat[2].st === 'pass' && r2.edits === 1 && r2.changed['uat:gulf-scm:UAT-103'] === 'fail');
  await a.store.setStatus('/x', 'uat', 'gulf-scm', 'UAT-103', 'fail');
  T.check('back to the shipped status: the change forgotten', JSON.stringify(JSON.parse(a.storage.getItem('practice:edits'))) === '{}' && (await a.store.load('/x')).edits === 0);
  const bad = await a.store.setStatus('/x', 'uat', 'gulf-scm', 'UAT-999', 'pass');
  T.check('an item not in the portfolio: refused in words', !bad.ok && /no longer in the portfolio/.test(bad.body.error));

  T.section('reset');
  await a.store.setStatus('/x', 'setups', 'gulf-scm', 'ST-08', 'done');
  await a.store.setStatus('/x', 'raid', 'equiprite', 'R-01', 'closed');
  T.eq('two changes', (await a.store.load('/x')).edits, 2);
  const before = a.heard.length;
  const z = await a.store.reset();
  T.check('reset: none left, every tab told', z.ok && (await a.store.load('/x')).edits === 0 && a.heard.length === before + 1 && a.heard[a.heard.length - 1].reset === true);

  T.section('kept from last time, and what cannot be kept');
  const b = setup({ storage: { 'practice:edits': JSON.stringify({ 'setups:meridian-hcm:ST-05': 'done', 'junk': 'x' }) } });
  const rb = await b.store.load('/x');
  T.check('changes kept on this PC applied at the start; junk ignored', rb.edits === 1 && rb.body.projects[1].setups[4].st === 'done');
  const c = setup({ storage: { 'practice:edits': '{not json' } });
  T.check('a broken store: as if empty', (await c.store.load('/x')).edits === 0);

  T.section('a portfolio that cannot be read');
  const d = setup({ status: 404 });
  const rd = await d.store.load('/x');
  T.check('a 404: not ok, said in words', !rd.ok && /could not be read \(HTTP 404\)/.test(rd.body.error));
  const e = setup({ fail: true });
  const re = await e.store.load('/x');
  T.check('offline: not ok, said in words, no throw', !re.ok && /offline/.test(re.body.error));
  await e.store.load('/x');
  T.eq('…and tried again next time', e.fetched.length, 2);
  T.report();
})().catch((err) => { console.error(err); process.exitCode = 1; });

function M(r) { return r.body.projects[0]; }
