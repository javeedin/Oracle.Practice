define(['vb/action/actionChain', 'resources/js/practiceStore', 'resources/js/shellBus'], (ActionChain, store, bus) => {
  'use strict';

  // The Knowledge base opened (or handed a category by another screen: bus.focus('kb', { cat })): the articles, on the
  // category last chosen on this computer.
  const CAT_KEY = 'practice.kbcat';
  class loadChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      const path = context.$application.path;
      // handed a category while already open: shown at once
      bus.onFocus('kb', () => { const h = bus.takeFocus('kb'); if (h && h.cat) v.cat = String(h.cat); });
      const handed = bus.takeFocus('kb');
      if (handed && handed.cat) v.cat = String(handed.cat);
      else { try { v.cat = localStorage.getItem(CAT_KEY) || 'All'; } catch (e) { v.cat = 'All'; } }
      const read = async () => {
        const r = await store.load(path);
        if (r.ok) { v.portfolio = r.body; v.error = ''; } else v.error = (r.body && r.body.error) || 'The knowledge base could not be read.';
      };
      store.onChange('kb', read);
      await read();
    }
  }
  return loadChain;
});
