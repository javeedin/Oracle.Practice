define(['vb/action/actionChain', 'resources/js/practiceOpen'], (ActionChain, open) => {
  'use strict';

  // Projects: a health filter chosen, a card opened (its project's tab).
  const RAGS = ['all', 'red', 'amber', 'green', 'differs'];
  class actChain extends ActionChain {
    async run(context, { act, key, name }) {
      const v = context.$page.variables;
      if (act === 'rag') { v.fRag = RAGS.indexOf(key) !== -1 ? key : 'all'; return; }
      if (act === 'project') open.project(key, name, '');
    }
  }
  return actChain;
});
