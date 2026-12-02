define([
  'vb/action/actionChain',
  'vb/action/actions',
], (ActionChain, Actions) => {
  'use strict';

  // A project under the menu: its tab opened (or shown).
  class railChain extends ActionChain {
    async run(context, { id, name }) {
      if (!id) return;
      await Actions.callChain(context, { chain: 'openChain', params: { record: 'project', params: { id: String(id), name: String(name || '') } } });
    }
  }

  return railChain;
});
