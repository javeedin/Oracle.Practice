define(['vb/action/actionChain', 'resources/js/practiceOpen'], (ActionChain, open) => {
  'use strict';

  // The Knowledge base: a category chosen (kept on this computer), an article opened in its tab.
  const CAT_KEY = 'practice.kbcat';
  class actChain extends ActionChain {
    async run(context, { act, key, name }) {
      const v = context.$page.variables;
      if (act === 'cat') {
        v.cat = key || 'All';
        try { localStorage.setItem(CAT_KEY, v.cat); } catch (e) { /* private mode */ }
        return;
      }
      if (act === 'article') open.article(key, name);
    }
  }
  return actChain;
});
