define([
  'vb/action/actionChain',
  'resources/js/nav',
  'resources/js/practiceModel',
], (ActionChain, nav, M) => {
  'use strict';

  // The search box (Ctrl K): the screens matching what is typed (nav.search), then everything in the portfolio —
  // projects, setups, flows, UAT scripts, articles — every word found (practiceModel.search), a heading per group.
  // keep: the match chosen before stays chosen when the list is drawn again.
  const PER_GROUP = 5;
  // what a match opens, in the hint at its right
  const HINT = { setups: 'Setups', flows: 'Flows', uat: 'UAT', raid: 'RAID' };
  const hintOf = (o) => (o.params && HINT[o.params.tab]) || (o.record === 'article' ? 'Article' : 'Project');

  class searchChain extends ActionChain {
    async run(context, { keep }) {
      const pv = context.$page.variables;
      const q = String(pv.query || '');
      const before = pv.results || [];
      const chosen = keep ? (before.filter((r) => r.n === pv.resultIndex && r.type !== 'head')[0] || {}).key : '';
      const rows = [];
      let n = 0;
      const screens = nav.search(q);
      if (screens.length) {
        rows.push({ type: 'head', key: 'head:screens', label: 'Screens', count: screens.length });
        screens.forEach((h) => rows.push({ type: 'row', n: n++, key: 'nav:' + h.id, icon: h.icon, label: h.label, sub: h.group, hint: 'Screen',
          title: 'Open ' + h.label, open: { navId: h.id } }));
      }
      M.search(pv.portfolio, q, PER_GROUP).forEach((g) => {
        rows.push({ type: 'head', key: 'head:' + g.group, label: g.group, count: g.count });
        g.items.forEach((h, i) => rows.push({ type: 'row', n: n++, key: g.group + ':' + i + ':' + h.label, icon: h.icon, label: h.label, sub: h.sub,
          hint: hintOf(h.open),
          title: 'Open ' + h.label, open: h.open }));
      });
      const at = chosen ? rows.filter((r) => r.key === chosen && r.n !== undefined)[0] : null;
      pv.results = rows;
      pv.resultIndex = at ? at.n : 0;
      pv.search = { count: n, forQuery: q, foot: pv.portfolio ? 'Searches the screens and every project, setup, flow, UAT script and article' : 'Searches the screens (the portfolio is still loading)' };
      pv.showResults = !!q.trim();
    }
  }

  return searchChain;
});
