define(['vb/action/actionChain', 'resources/js/practiceOpen'], (ActionChain, open) => {
  'use strict';

  // The Setup tracker: a project opened on its Setups.
  class actChain extends ActionChain {
    async run(context, { act, key, name }) {
      if (act === 'project') open.project(key, name, 'setups');
    }
  }
  return actChain;
});
