define(['vb/action/actionChain', 'resources/js/practiceModel', 'resources/js/practiceOpen'], (ActionChain, M, open) => {
  'use strict';

  // A project's tab: a section chosen (a tab, or one of its figures), back to Projects, a lesson opened (its article).
  class actChain extends ActionChain {
    async run(context, { act, key, name }) {
      const v = context.$page.variables;
      if (act === 'section') { v.section = M.section(key); return; }
      if (act === 'back') { open.screen('projects'); return; }
      if (act === 'article') open.article(key, name);
    }
  }

  return actChain;
});
