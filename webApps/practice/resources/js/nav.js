define([], function () {
  'use strict';

  // Oracle Practice's menu (Build.Rite's nav.js): the practice (its dashboard and projects), delivery across every
  // project (setups, UAT) and what the practice knows (the knowledge base). Every item shows: there is no page access
  // to load yet (the production build adds sign-in).
  //
  // Item:
  //   id          the tab id of the screen, and what the menu and the search box open
  //   route       { flow, page } of the screen
  //   keywords    extra words the search box matches
  var PRODUCT = { id: 'practice', name: 'Oracle Practice', home: 'dashboard' };

  var GROUPS = [
    { key: 'practice', label: 'Practice', items: [
      // The governance dashboard (the first screen, pinned): the practice's figures, every project by delivery health
      // with its health signal, and the open risks and issues that need attention (flows/practice dashboard).
      { id: 'dashboard', label: 'Dashboard', icon: 'oj-ux-ico-chart-bar', route: { flow: 'practice', page: 'dashboard' },
        keywords: 'dashboard overview governance kpi health rag attention risks issues practice home signals' },
      // Every engagement, filtered by health or by words; each opens in a tab of its own (flows/practice projects).
      { id: 'projects', label: 'Projects', icon: 'oj-ux-ico-folder', route: { flow: 'practice', page: 'projects' },
        keywords: 'projects engagements implementations clients customers phase go-live lead fusion' }
    ] },
    { key: 'delivery', label: 'Delivery', items: [
      // Module setup progress for every engagement, and the modules across the practice (flows/practice setups).
      { id: 'setups', label: 'Setup tracker', icon: 'oj-ux-ico-clipboard-list', route: { flow: 'practice', page: 'setups' },
        keywords: 'setups setup tracker configuration modules functional setup manager tasks blocked checklist' },
      // Test execution and pass rate for every engagement (flows/practice uat).
      { id: 'uat', label: 'UAT tracker', icon: 'oj-ux-ico-check-circle', route: { flow: 'practice', page: 'uat' },
        keywords: 'uat testing test scripts pass fail blocked not run user acceptance' }
    ] },
    { key: 'knowledge', label: 'Knowledge', items: [
      // How-tos, decisions, known issues and SQL, searchable; each article opens in a tab of its own (flows/practice kb).
      { id: 'kb', label: 'Knowledge base', icon: 'oj-ux-ico-book', route: { flow: 'practice', page: 'kb' },
        keywords: 'knowledge base kb articles how-to concept decision known issue sql lessons learned' }
    ] }
  ];

  var ITEMS = {};
  GROUPS.forEach(function (g) { g.items.forEach(function (it) { it.group = g.key; it.built = true; ITEMS[it.id] = it; }); });

  // Screens that open a record in a tab of its own: the tab id is kind + ':' + key, so a record opens once.
  var RECORDS = {
    // One project ({ id, name, tab }): its Overview, Setups, Flows, UAT and RAID, in a tab of its own; tab = the section
    // to open on (flows/practice project).
    project: { flow: 'practice', page: 'project', icon: 'oj-ux-ico-folder', navId: 'projects',
      key: function (p) { return p ? String(p.id || '') : ''; },
      title: function (p) { return (p && p.name) || 'Project'; } },
    // One knowledge base article ({ id, title }): its text, where it applies and where the practice has hit it
    // (flows/practice article).
    article: { flow: 'practice', page: 'article', icon: 'oj-ux-ico-book', navId: 'kb',
      key: function (p) { return p ? String(p.id || '') : ''; },
      title: function (p) { return (p && p.title) || 'Article'; } }
  };

  /** The page the tab of a menu item shows. */
  function routeOf(it) {
    return it ? { flow: it.route.flow, page: it.route.page, params: {} } : null;
  }

  /** Every item shows. */
  function itemVisible(it) { return !!it && !!ITEMS[it.id]; }

  /** The menu: every group with its items. */
  function visibleGroups() {
    return GROUPS.map(function (g) { return { key: g.key, label: g.label, items: g.items.slice() }; });
  }

  /** Search box: menu items matching the text (label, group, keywords), best first. */
  function search(text) {
    var q = String(text || '').trim().toLowerCase();
    if (!q) return [];
    var out = [];
    GROUPS.forEach(function (g) {
      g.items.forEach(function (it) {
        var label = it.label.toLowerCase();
        var hay = label + ' ' + (g.label || '').toLowerCase() + ' ' + (it.keywords || '');
        var score = label.indexOf(q) === 0 ? 0 : (label.indexOf(q) !== -1 ? 1 : (hay.indexOf(q) !== -1 ? 2 : -1));
        if (score >= 0) out.push({ id: it.id, label: it.label, icon: it.icon, group: g.label, score: score });
      });
    });
    return out.sort(function (a, b) { return a.score - b.score || a.label.localeCompare(b.label); });
  }

  return {
    GROUPS: GROUPS,
    ITEMS: ITEMS,
    RECORDS: RECORDS,
    item: function (id) { return ITEMS[id] || null; },
    product: PRODUCT,
    routeOf: routeOf,
    visibleGroups: visibleGroups,
    itemVisible: itemVisible,
    search: search
  };
});
