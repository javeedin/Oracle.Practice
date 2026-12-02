define(['resources/js/practiceModel'], (M) => {
  'use strict';

  // Delivery → UAT tracker: binding helpers over resources/js/practiceModel.js. None uses `this`.
  class PageModule {
    rows(pf) { return M.rollupUat(pf); }
    failing(pf) { return M.failing(pf); }
  }

  return PageModule;
});
