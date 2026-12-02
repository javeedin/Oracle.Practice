define([
  'vb/action/actionChain',
  'vb/action/actions',
  'resources/js/practiceStore',
], (ActionChain, Actions, store) => {
  'use strict';

  // Your menu → Reset to the shipped portfolio: asked once, then every status change kept on this PC is forgotten and
  // every tab reads the portfolio again (practiceStore tells them).
  class resetChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      const n = v.edits || 0;
      if (!n) return;
      if (typeof window !== 'undefined' && window.confirm && !window.confirm('Forget the ' + n + ' status change' + (n === 1 ? '' : 's') + ' kept on this computer and show the shipped portfolio?')) return;
      await store.reset();
      v.profileOpen = false;
      await Actions.callChain(context, { chain: 'toastChain', params: { message: 'Back to the shipped portfolio: ' + n + ' change' + (n === 1 ? '' : 's') + ' forgotten.', tone: 'success' } });
    }
  }

  return resetChain;
});
