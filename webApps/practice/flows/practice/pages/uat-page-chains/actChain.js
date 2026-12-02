define(['vb/action/actionChain', 'resources/js/practiceOpen'], (ActionChain, open) => {
  'use strict';

  // The UAT tracker: a project (or a failing script's project) opened on its UAT, a lesson opened (its article).
  class actChain extends ActionChain {
    async run(context, { act, key, name }) {
      if (act === 'project' || act === 'script') { open.project(key, name, 'uat'); return; }
      if (act === 'article') open.article(key, name);
    }
  }
  return actChain;
});
