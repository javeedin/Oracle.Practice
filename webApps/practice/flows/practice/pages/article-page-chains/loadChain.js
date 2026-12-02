define(['vb/action/actionChain', 'resources/js/practiceStore', 'resources/js/practiceModel', 'resources/js/shellBus'], (ActionChain, store, M, bus) => {
  'use strict';

  // An article's tab opened: the article, and what it is seen in (read again whenever a status changes in any tab: a
  // risk closed is no longer where the practice meets it). Opened by a deep link without a title, its tab takes it.
  class loadChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      const path = context.$application.path;
      const read = async () => {
        const r = await store.load(path);
        if (r.ok) { v.portfolio = r.body; v.error = ''; } else v.error = (r.body && r.body.error) || 'The article could not be read.';
      };
      store.onChange('article:' + v.id, read);
      await read();
      const a = v.portfolio && M.article(v.portfolio, v.id);
      if (a && !v.title) bus.rename('article:' + v.id, a.title);
    }
  }
  return loadChain;
});
