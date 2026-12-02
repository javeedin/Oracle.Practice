define([
  'vb/action/actionChain',
  'resources/js/practiceStore',
], (ActionChain, store) => {
  'use strict';

  // The portfolio for the shell (opening, and after a status changed or was reset in any tab): the projects under the
  // menu, the menu's counts, what the search box searches, and how many changes are kept on this PC.
  class portfolioChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      const r = await store.load(context.$application.path);
      if (!r.ok) return;
      v.portfolio = r.body;
      v.edits = r.edits || 0;
    }
  }

  return portfolioChain;
});
