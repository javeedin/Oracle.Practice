define(['resources/js/practiceModel'], (M) => {
  'use strict';

  // Delivery → Setup tracker: binding helpers over resources/js/practiceModel.js. None uses `this`.
  class PageModule {
    rows(pf) { return M.rollupSetups(pf); }
    heat(pf) { return M.moduleHeat(pf); }
  }

  return PageModule;
});
