define([
  'vb/action/actionChain',
  'vb/action/actions',
  'resources/js/shellBus',
], (ActionChain, Actions, bus) => {
  'use strict';

  // A match chosen (a click, or Enter): a screen, or a record in its tab — a project (on the section the match is in:
  // a setup task opens its Setups, a UAT script its UAT), an article.
  class resultChain extends ActionChain {
    async run(context, { index }) {
      const pv = context.$page.variables;
      const n = Number(index);
      const r = (pv.results || []).filter((x) => x.n === n && x.type === 'row')[0];
      const box = document.getElementById('nxCommand');
      pv.showResults = false;
      pv.query = '';
      if (box) { box.value = ''; box.blur(); }
      if (!r || !r.open) return;
      const o = r.open;
      if (o.record) {
        await Actions.callChain(context, { chain: 'openChain', params: { record: o.record, params: o.params || {} } });
        // a project's tab already open: it moves to the section asked for
        if (o.record === 'project' && o.params && o.params.tab) bus.emit('project-section', { id: o.params.id, tab: o.params.tab });
        return;
      }
      await Actions.callChain(context, { chain: 'openChain', params: { navId: o.navId } });
    }
  }

  return resultChain;
});
