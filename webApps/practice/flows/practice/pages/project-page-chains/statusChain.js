define([
  'vb/action/actionChain',
  'resources/js/practiceStore',
  'resources/js/practiceModel',
  'resources/js/shellBus',
], (ActionChain, store, M, bus) => {
  'use strict';

  // A status changed in place (a setup task, a UAT script, a RAID item): kept on this PC (practiceStore), which tells
  // every tab — this one, the dashboard, the trackers, the menu — and said in a toast.
  const WORDS = { setups: M.SETUP, uat: M.UAT, raid: M.RAID_ST };

  class statusChain extends ActionChain {
    async run(context, { kind, item, value }) {
      const v = context.$page.variables;
      if (!WORDS[kind] || !WORDS[kind][value] || !item) return;
      const r = await store.setStatus(context.$application.path, kind, v.id, item, value);
      if (!r.ok) { bus.toast((r.body && r.body.error) || 'The change was not kept.', 'error'); return; }
      const p = v.portfolio && M.project(v.portfolio, v.id);
      const it = p && (p[kind] || []).filter((x) => x.id === item)[0];
      const label = it ? (it.task || it.title || item) : item;
      bus.toast(label + ': ' + WORDS[kind][value].label + ' — kept on this computer.', 'success');
    }
  }

  return statusChain;
});
