define([], function () {
  'use strict';

  // How a screen inside a tab talks to the shell around it (Build.Rite's shellBus): open a screen or a record in a tab,
  // name its own tab, show a toast, and tell the other tabs that something changed. Each tab is its own flow under
  // oj-vb-switcher, so this one module (loaded once) is the line between them: the shell registers itself; requests
  // made before it has are queued.
  //
  //   bus.open({ navId: 'kb' })
  //   bus.open({ record: 'project', params: { id: 'gulf-scm', name: 'Gulf Rentals — SCM & Finance' } })
  //   bus.rename('project:gulf-scm', 'Gulf Rentals')
  //   bus.toast('Status changed', 'success')
  //   bus.emit('practice-changed', {})          // every screen listening with bus.on reads the portfolio again
  var handler = null;
  var queue = [];
  var guards = {};
  var focusFns = {};
  var focusWaiting = {};
  var topicFns = {}; // topic → { screen: fn }: what one tab changed, heard by the others (bus.emit / bus.on)

  function send(req) {
    if (handler) handler(req);
    else queue.push(req);
  }

  return {
    /** The shell: fn(request) receives { action: 'open' | 'rename' | 'toast' | 'close', … }. */
    register: function (fn) {
      handler = fn;
      queue.splice(0).forEach(function (r) { fn(r); });
    },
    open: function (req) { send(Object.assign({ action: 'open' }, req || {})); },
    rename: function (id, title) { send({ action: 'rename', id: id, title: title }); },
    close: function (id) { send({ action: 'close', id: id }); },
    // action: { label, navId } — a button on the toast that opens that screen
    toast: function (message, tone, action) { send({ action: 'toast', message: message, tone: tone || 'info', act: action || null }); },
    /** While work in a tab must not be cut off, what closing it would interrupt; null lifts it. */
    guard: function (tabId, message) {
      if (message) guards[tabId] = String(message);
      else delete guards[tabId];
    },
    /** What closing these tabs would interrupt, in words, or '' (the shell asks before closing). */
    closeWarning: function (tabIds) {
      return (tabIds || []).map(function (id) { return guards[id]; }).filter(function (m) { return !!m; }).join(' ');
    },
    /**
     * Opens a screen on one thing: bus.focus('kb', { cat: 'SQL' }) opens the Knowledge base on SQL. The screen reads what
     * it was handed with takeFocus: at once when its tab is already open (onFocus), else once it has loaded.
     */
    focus: function (navId, what) {
      focusWaiting[navId] = what || {};
      send({ action: 'open', navId: navId });
      if (focusFns[navId]) {
        try { focusFns[navId](); } catch (e) { /* a closed tab's page: the next one takes it once loaded */ }
      }
    },
    /** A screen that can be opened on one thing: fn() runs when something is handed to it while it is open. */
    onFocus: function (navId, fn) { focusFns[navId] = fn; },
    /** What was handed to a screen, once; null when nothing waits. */
    takeFocus: function (navId) {
      var w = focusWaiting[navId] || null;
      delete focusWaiting[navId];
      return w;
    },
    /** Something changed that other tabs show (a status changed in a project's tab): each screen listening reads it again. */
    emit: function (topic, data) {
      var fns = topicFns[topic] || {};
      Object.keys(fns).forEach(function (k) { try { fns[k](data); } catch (e) { /* a closed tab's page */ } });
    },
    /** A screen listens to a topic (one listener per screen: the latest page of it). */
    on: function (topic, screen, fn) { (topicFns[topic] = topicFns[topic] || {})[screen] = fn; },
    /** A screen stops listening (its tab closed). */
    off: function (topic, screen) { if (topicFns[topic]) delete topicFns[topic][screen]; }
  };
});
