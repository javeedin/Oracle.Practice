define(['vb/action/actionChain'], (ActionChain) => {
  'use strict';

  // Opens or closes the menu under your name (who you are, your colours, your changes); the other popups close.
  class profileChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      v.profileOpen = !v.profileOpen;
      v.tabMenuOpen = false;
      v.showResults = false;
    }
  }

  return profileChain;
});
