/*
 * Shared test harness (Build.Rite's tests/_harness.js): assertions (check, eq, section, report — a suite exits non-zero
 * on a failure), the paths the suites read (Oracle Practice's app, webApps/practice), and an AMD loader that runs the
 * app's resources/js modules in plain Node — each module's define() deps resolved from resources/js, or from the
 * stand-ins a suite passes (window, localStorage, a VB module).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'webApps', 'practice');
const DATA = path.join(APP, 'resources', 'data', 'practice.json');

// ── assertions ───────────────────────────────────────────────────────

function makeAsserter() {
  const state = { pass: 0, fail: 0, failures: [] };

  function check(name, cond, detail) {
    if (cond) { state.pass++; console.log('  ok   ' + name); }
    else {
      state.fail++;
      state.failures.push(name + (detail ? ' - ' + detail : ''));
      console.log('  FAIL ' + name + (detail ? ' - ' + detail : ''));
    }
  }
  function eq(name, actual, expected) {
    check(name, actual === expected, 'expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
  }
  function section(t) { console.log('\n=== ' + t + ' ==='); }

  function report() {
    console.log('\n' + '='.repeat(60));
    console.log('passed: ' + state.pass + '   failed: ' + state.fail);
    if (state.failures.length) {
      console.log('\nFAILURES:');
      state.failures.forEach((f) => console.log('  - ' + f));
    }
    // Set the code and let node drain stdout rather than process.exit() (Build.Rite's note: a hard exit while stdout is
    // a redirected pipe can tear it down mid-flush).
    process.exitCode = state.fail ? 1 : 0;
  }

  return { check, eq, section, report, state };
}

function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

/** The shipped portfolio, a fresh copy each call. */
function portfolio() { return readJson(DATA); }

/**
 * Loads an AMD module of the app ('resources/js/practiceModel', or a page module 'flows/practice/pages/dashboard-page')
 * with its dependencies. stubs: { 'resources/js/shellBus': {...}, 'vb/action/actionChain': class {} } replaces a
 * dependency; globals: what the module sees as globals (window, document, localStorage…). Each call loads afresh.
 */
function amd(name, stubs, globals) {
  const cache = {};
  const ctx = vm.createContext(Object.assign({ console, setTimeout, clearTimeout, Promise, JSON, Math, Date, Intl, URLSearchParams }, globals || {}));
  function load(n) {
    if (stubs && Object.prototype.hasOwnProperty.call(stubs, n)) return stubs[n];
    if (cache[n]) return cache[n];
    const file = path.join(APP, n + '.js');
    if (!fs.existsSync(file)) throw new Error('No module ' + n + ' (and no stand-in for it)');
    let out;
    ctx.define = (deps, factory) => {
      if (typeof deps === 'function') { out = deps(); return; }
      out = factory.apply(null, deps.map((d) => (d === 'require' ? () => {} : load(d))));
    };
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
    cache[n] = out;
    return out;
  }
  return load(name);
}

/** A localStorage stand-in. */
function memoryStorage(init) {
  const m = Object.assign({}, init || {});
  return {
    getItem: (k) => (Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null),
    setItem: (k, v) => { m[k] = String(v); },
    removeItem: (k) => { delete m[k]; },
    dump: () => Object.assign({}, m),
  };
}

module.exports = { ROOT, APP, DATA, makeAsserter, readJson, portfolio, amd, memoryStorage };
