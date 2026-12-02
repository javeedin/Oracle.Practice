define(['resources/js/practiceModel'], (M) => {
  'use strict';

  // Knowledge → Knowledge base: binding helpers over resources/js/practiceModel.js. None uses `this`.
  class PageModule {
    cats(pf, cat) { return M.kbCats(pf, cat); }
    articles(pf, cat, text) { return M.kbList(pf, cat, text); }
  }

  return PageModule;
});
