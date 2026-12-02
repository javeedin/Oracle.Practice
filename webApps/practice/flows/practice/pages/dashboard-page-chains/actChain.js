define(['vb/action/actionChain', 'resources/js/practiceOpen'], (ActionChain, open) => {
  'use strict';

  // The Dashboard's buttons: a figure opens what it summarises (Open risks & issues: the list below), a card its
  // project, a risk its project's RAID, a lesson its article.
  class actChain extends ActionChain {
    async run(context, { act, key, name }) {
      if (act === 'screen') { open.screen(key); return; }
      if (act === 'kpi') {
        if (key === 'attention') {
          const el = document.getElementById('opAttention');
          if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        open.screen(key);
        return;
      }
      if (act === 'project') { open.project(key, name, ''); return; }
      if (act === 'risk') { open.project(key, name, 'raid'); return; }
      if (act === 'article') open.article(key, name);
    }
  }

  return actChain;
});
