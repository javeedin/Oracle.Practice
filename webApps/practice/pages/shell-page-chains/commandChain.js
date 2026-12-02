define([
  'vb/action/actionChain',
  'vb/action/actions',
], (ActionChain, Actions) => {
  'use strict';

  // The search box, as it is typed (Build.Rite's commandChain): the words are kept at once, and the matches (searchChain)
  // are worked out once typing pauses (DEBOUNCE_MS), so typing never waits for them. Enter and the arrow keys do not wait
  // for the pause (commandKeyChain asks for the matches at once).
  const DEBOUNCE_MS = 80;
  let seq = 0;

  class commandChain extends ActionChain {
    async run(context, { text }) {
      const pv = context.$page.variables;
      const q = String(text || '');
      pv.query = q;
      const mine = ++seq;
      if (!q.trim()) {
        pv.showResults = false;
        pv.results = [];
        pv.search = Object.assign({}, pv.search || {}, { forQuery: '', count: 0 });
        return;
      }
      await new Promise((r) => setTimeout(r, DEBOUNCE_MS));
      if (mine !== seq) return;
      await Actions.callChain(context, { chain: 'searchChain', params: {} });
    }
  }

  return commandChain;
});
