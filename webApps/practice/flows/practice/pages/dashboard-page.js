define(['resources/js/practiceModel'], (M) => {
  'use strict';

  // Practice → Dashboard: binding helpers over resources/js/practiceModel.js. None uses `this`: a binding may call one
  // detached. Each takes the portfolio, so the screen is drawn again when a status changes in any tab.
  class PageModule {
    kpis(pf) { return M.kpis(pf); }
    cards(pf) { return M.byHealth((pf && pf.projects) || []).map((p) => M.card(p, Date.now())); }
    attention(pf) { return M.attention(pf, Date.now(), 8); }
  }

  return PageModule;
});
