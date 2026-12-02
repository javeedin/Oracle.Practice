define(['resources/js/shellBus', 'resources/js/theme', 'resources/js/practiceStore', 'resources/js/practiceModel'], (bus, theme, store, M) => {
  'use strict';

  // The shell's page module (as Build.Rite's): the line from the screens in the tabs (shellBus) to the shell's chains,
  // the keyboard (Ctrl+K: the search box; Escape: close the open popup), a click outside the search list, and a status
  // changed in any tab (practiceStore), which the menu and the search follow.
  class PageModule {
    constructor(context) {
      // The colours chosen on this computer, before anything is drawn (theme.js; your menu, Colours).
      theme.apply(theme.load());
      const helper = context && typeof context.getEventHelper === 'function' ? context.getEventHelper() : null;
      const fire = (name, payload) => { if (helper) helper.fireCustomEvent(name, payload || {}); };
      bus.register((req) => fire('shellRequest', {
        action: req.action || 'open', navId: req.navId || '', record: req.record || '', params: req.params || {},
        id: req.id || '', title: req.title || '', message: req.message || '', tone: req.tone || '', act: req.act || {}, // an object always: VB refuses null for an object field
      }));
      store.onChange('shell', () => fire('portfolioChanged'));
      if (typeof document !== 'undefined' && !PageModule.keysBound) {
        PageModule.keysBound = true;
        document.addEventListener('keydown', (e) => {
          if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && String(e.key).toLowerCase() === 'k') {
            e.preventDefault();
            const box = document.getElementById('nxCommand');
            if (box) { box.focus(); box.select(); }
          } else if (e.key === 'Escape') {
            fire('dismiss');
          }
        });
        // The search list closes on a click anywhere outside the box and its list.
        document.addEventListener('pointerdown', (e) => {
          const inBox = e.target && typeof e.target.closest === 'function' && e.target.closest('.nx-command');
          if (!inBox && document.getElementById('nxResults')) fire('searchAway');
        }, true);
      }
    }

    /** The menu item to highlight: the current tab's own item (a record's list for a record tab). */
    activeNav(tabList, currentTab) {
      const t = (tabList || []).filter((x) => x.id === currentTab)[0];
      return t && String(t.id).indexOf('project:') !== 0 ? t.navId : '';
    }

    /** A count beside a menu item: the projects, the articles ('' for the others). */
    navCount(id, pf) {
      if (!pf) return '';
      if (id === 'projects') return String((pf.projects || []).length);
      if (id === 'kb') return String((pf.kb || []).length);
      return '';
    }

    /** The projects under the menu, the ones that need it most first. */
    railProjects(pf) {
      return M.byHealth((pf && pf.projects) || []).map((p) => ({ id: p.id, name: p.name, rag: p.rag, ragLabel: (M.RAG[p.rag] || M.RAG.green).label }));
    }

    editsText(n) {
      return n > 0 ? n + ' status change' + (n === 1 ? ' is' : 's are') + ' kept on this computer, shown on every screen. Reset puts the shipped portfolio back.'
        : 'None. A status you change on a project (a setup task, a UAT script, a RAID item) is kept on this computer.';
    }

    /** The colour themes, for the picker in your menu. */
    themes() { return theme.THEMES; }
    /** A theme's swatch: the menu's colour and the page head's. */
    swatch(t) { return theme.swatch(t); }
    /** The menu's looks. */
    menus() { return theme.MENUS; }
  }

  return PageModule;
});
