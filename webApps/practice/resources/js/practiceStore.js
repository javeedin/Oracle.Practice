define(['resources/js/practiceModel', 'resources/js/shellBus'], function (M, bus) {
  'use strict';

  // The portfolio, for every screen: the one shipped with the app (resources/data/practice.json), with the status
  // changes made on this PC applied (a setup task done, a UAT script passed, a risk closed). The changes are kept on this
  // computer (localStorage) until the production build stores them for the team; Reset puts the shipped data back.
  // A change is told to every open tab (bus.emit 'practice-changed'), so the dashboard and the trackers follow at once.
  //
  // Every call resolves { ok, status, body } and never throws (as Build.Rite's clients do).
  var EDITS_KEY = 'practice:edits';
  var TOPIC = 'practice-changed';
  var shipped = null; // the shipped portfolio, read once while the app runs (a promise)

  function rel(base, p) {
    var b = base || '';
    if (b && b.charAt(b.length - 1) !== '/') b += '/';
    return b + p;
  }
  function getJson(url) {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function') return Promise.resolve({ ok: false, status: 0, body: { error: 'Not in a browser.' } });
    return window.fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then(function (r) {
      return r.text().then(function (t) {
        var b = null;
        try { b = t ? JSON.parse(t) : null; } catch (e) { b = null; }
        return { ok: r.ok && !!b, status: r.status, body: b || { error: 'The portfolio could not be read (HTTP ' + r.status + ').' } };
      });
    }, function (e) { return { ok: false, status: 0, body: { error: 'The portfolio could not be read: ' + ((e && e.message) || e) } }; });
  }

  function store() { try { return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null; } catch (e) { return null; } }
  function readEdits() {
    var s = store();
    if (!s) return {};
    try { var e = JSON.parse(s.getItem(EDITS_KEY) || 'null'); return e && typeof e === 'object' && !Array.isArray(e) ? e : {}; } catch (er) { return {}; }
  }
  function writeEdits(e) {
    var s = store();
    if (!s) return false;
    try { s.setItem(EDITS_KEY, JSON.stringify(e || {})); return true; } catch (er) { return false; }
  }

  /** The shipped portfolio (read once). */
  function base(appPath) {
    if (!shipped) {
      shipped = getJson(rel(appPath, 'resources/data/practice.json')).then(function (r) {
        if (!r.ok) shipped = null; // a failed read is tried again next time
        return r;
      });
    }
    return shipped;
  }

  /**
   * The portfolio as this PC sees it: { ok, body: portfolio, edits: how many changes apply, changed: { key: shipped
   * status } for each item changed here (practiceModel.editKey) }.
   */
  function load(appPath) {
    return base(appPath).then(function (r) {
      if (!r.ok) return r;
      var e = readEdits();
      return { ok: true, status: r.status, body: M.applyEdits(r.body, e), edits: M.editCount(r.body, e), changed: M.changed(r.body, e) };
    });
  }

  /**
   * Changes the status of an item (kind: setups | uat | raid) and tells every tab. Back to the shipped status: the change
   * is forgotten. Resolves { ok, edits }.
   */
  function setStatus(appPath, kind, projectId, itemId, status) {
    return base(appPath).then(function (r) {
      if (!r.ok) return r;
      var p = M.project(r.body, projectId);
      var item = p && (p[kind] || []).filter(function (x) { return x.id === itemId; })[0];
      if (!item) return { ok: false, status: 0, body: { error: 'That item is no longer in the portfolio.' } };
      var e = readEdits();
      var k = M.editKey(kind, projectId, itemId);
      if (item.st === status) delete e[k];
      else e[k] = status;
      if (!writeEdits(e)) return { ok: false, status: 0, body: { error: 'This browser will not keep the change (private mode?).' } };
      bus.emit(TOPIC, { kind: kind, project: projectId, item: itemId, status: status });
      return { ok: true, status: 200, body: {}, edits: M.editCount(r.body, e) };
    });
  }

  /** Forgets every change made on this PC and tells every tab. */
  function reset() {
    writeEdits({});
    bus.emit(TOPIC, { reset: true });
    return Promise.resolve({ ok: true, status: 200, body: {}, edits: 0 });
  }

  /** A screen follows the portfolio: fn() runs after any change (one listener per screen). */
  function onChange(screen, fn) { bus.on(TOPIC, screen, fn); }

  return { EDITS_KEY: EDITS_KEY, TOPIC: TOPIC, load: load, setStatus: setStatus, reset: reset, onChange: onChange };
});
