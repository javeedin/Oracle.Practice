define(['vb/action/actionChain', 'resources/js/practiceOpen'], (ActionChain, open) => {
  'use strict';

  // An article's tab: back to the Knowledge base, a project it applies to, where it is seen (the project on that
  // section: a risk its RAID, a script its UAT), another article.
  class actChain extends ActionChain {
    async run(context, { act, key, name, section }) {
      if (act === 'back') { open.screen('kb'); return; }
      if (act === 'project') { open.project(key, name, ''); return; }
      if (act === 'seen') { open.project(key, name, section || ''); return; }
      if (act === 'article') open.article(key, name);
    }
  }
  return actChain;
});
