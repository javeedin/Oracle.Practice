define(['vb/action/actionChain', 'resources/js/practiceStore'], (ActionChain, store) => {
  'use strict';

  // The Setup tracker opened: the portfolio as this PC sees it, and again whenever a status changes in any tab.
  class loadChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      const path = context.$application.path;
      const read = async () => {
        const r = await store.load(path);
        if (r.ok) { v.portfolio = r.body; v.error = ''; } else v.error = (r.body && r.body.error) || 'The portfolio could not be read.';
      };
      store.onChange('setups', read);
      await read();
    }
  }

  return loadChain;
});
