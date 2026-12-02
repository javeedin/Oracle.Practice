define(['resources/js/practiceModel', 'resources/js/fmt'], (M, fmt) => {
  'use strict';

  // One article's tab: binding helpers over resources/js/practiceModel.js. None uses `this`.
  const EMPTY = { id: '', title: '', kicker: '', meta: '', tags: [] };
  const art = (pf, id) => M.article(pf, id);

  class PageModule {
    head(pf, id) {
      const a = art(pf, id);
      if (!a) return EMPTY;
      return { id: a.id, title: a.title, kicker: a.cat + ' · ' + M.moduleName(pf, a.module), meta: a.author + ' · updated ' + fmt.date(a.updated), tags: a.tags || [] };
    }
    blocks(pf, id) { return M.blocks(art(pf, id)); }
    seenIn(pf, id) { return M.seenIn(pf, art(pf, id)); }
    usedOn(pf, id) { return M.usedOn(pf, art(pf, id)); }
    seeAlso(pf, id) { return M.seeAlso(pf, art(pf, id)); }
  }

  return PageModule;
});
