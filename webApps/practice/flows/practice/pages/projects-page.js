define(['resources/js/practiceModel'], (M) => {
  'use strict';

  // Practice → Projects: binding helpers over resources/js/practiceModel.js. None uses `this`.
  const all = (pf) => M.byHealth((pf && pf.projects) || []).map((p) => M.card(p, Date.now()));
  const keep = (c, rag) => (rag === 'differs' ? c.signal.differs : (!rag || rag === 'all' || c.rag === rag));

  class PageModule {
    subText(pf) {
      const n = ((pf && pf.projects) || []).length;
      return n ? 'Every Fusion implementation the practice is running: ' + n + ' project' + (n === 1 ? '' : 's') + '.' : 'Every Fusion implementation the practice is running.';
    }
    chips(pf, rag) {
      const cs = all(pf);
      const n = (fn) => cs.filter(fn).length;
      return [
        { key: 'all', label: 'All', count: cs.length, on: !rag || rag === 'all', dot: '', title: 'Every project' },
        { key: 'red', label: 'At risk', count: n((c) => c.rag === 'red'), on: rag === 'red', dot: 'red', title: 'Declared at risk' },
        { key: 'amber', label: 'Watch', count: n((c) => c.rag === 'amber'), on: rag === 'amber', dot: 'amber', title: 'Declared watch' },
        { key: 'green', label: 'On track', count: n((c) => c.rag === 'green'), on: rag === 'green', dot: 'green', title: 'Declared on track' },
        { key: 'differs', label: 'Signals differ', count: n((c) => c.signal.differs), on: rag === 'differs', dot: '', title: 'Projects whose own figures say something other than their declared RAG' }
      ];
    }
    cards(pf, rag, text) {
      const ws = String(text || '').toLowerCase().split(/\s+/).filter(Boolean);
      return all(pf).filter((c) => keep(c, rag)).filter((c) => {
        const hay = (c.name + ' ' + c.client + ' ' + c.phase + ' ' + c.lead).toLowerCase();
        return ws.every((w) => hay.indexOf(w) !== -1);
      });
    }
  }

  return PageModule;
});
