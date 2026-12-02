define(['resources/js/practiceModel', 'resources/js/fmt'], (M, fmt) => {
  'use strict';

  // One project's tab: binding helpers over resources/js/practiceModel.js. None uses `this`. Each takes the portfolio,
  // so the tab is drawn again when a status changes here or in any other tab.
  const EMPTY = { id: '', name: '', client: '', rag: 'green', ragLabel: '', phase: '', goLive: '', lead: '', pods: '', summary: '' };
  const NO_OVERVIEW = { kpis: [], modules: [], milestones: [], lessons: [], signal: { rag: 'green', icon: '', text: '', reasons: [] } };
  const proj = (pf, id) => M.project(pf, id);

  class PageModule {
    head(pf, id) {
      const p = proj(pf, id);
      if (!p) return EMPTY;
      return { id: p.id, name: p.name, client: p.client, rag: p.rag, ragLabel: (M.RAG[p.rag] || M.RAG.green).label, phase: p.phase,
        goLive: fmt.date(p.goLive), lead: p.lead, pods: p.pods, summary: p.summary };
    }
    sections(pf, id) { const p = proj(pf, id); return p ? M.sections(p) : []; }
    overview(pf, id) { const p = proj(pf, id); return p ? M.overview(pf, p, Date.now()) : NO_OVERVIEW; }
    /** The milestone rail: done, then the first one not done is next, the rest later. */
    milestones(pf, id) {
      const p = proj(pf, id);
      if (!p) return [];
      let nextSeen = false;
      return M.overview(pf, p, Date.now()).milestones.map((m) => {
        let state = 'later';
        if (m.done) state = 'done';
        else if (!nextSeen) { state = 'next'; nextSeen = true; }
        return Object.assign({}, m, { state });
      });
    }
    setupGroups(pf, id) { const p = proj(pf, id); return p ? M.setupGroups(pf, p) : []; }
    flows(pf, id) { const p = proj(pf, id); return p ? M.flows(p) : []; }
    uatRows(pf, id) { const p = proj(pf, id); return p ? M.uatRows(pf, p) : []; }
    uatSummary(pf, id) { const p = proj(pf, id); return p ? M.uatSummary(p) : { pct: 0, tone: 'grey', text: '' }; }
    raidRows(pf, id) { const p = proj(pf, id); return p ? M.raidRows(pf, p, Date.now()) : []; }
    /** 'changed here (was Not started)' for an item changed on this PC, else ''. */
    edited(changed, kind, projectId, itemId) {
      const was = changed && changed[M.editKey(kind, projectId, itemId)];
      if (!was) return '';
      const words = kind === 'setups' ? M.SETUP : (kind === 'uat' ? M.UAT : M.RAID_ST);
      return 'changed here (was ' + ((words[was] && words[was].label) || was) + ')';
    }
  }

  return PageModule;
});
