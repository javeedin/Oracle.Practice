define([
  'vb/action/actionChain',
  'resources/js/practiceStore',
  'resources/js/practiceModel',
  'resources/js/shellBus',
], (ActionChain, store, M, bus) => {
  'use strict';

  // A project's tab opened: the portfolio as this PC sees it (again whenever a status changes in any tab), on the
  // section it was opened for. Opened from another screen on a section while already open (practiceOpen.project), it
  // moves there. Opened by a deep link without a name, its tab takes the project's name.
  class loadChain extends ActionChain {
    async run(context) {
      const v = context.$page.variables;
      const path = context.$application.path;
      const screen = 'project:' + v.id;
      v.section = M.section(v.tab);
      const read = async () => {
        const r = await store.load(path);
        if (!r.ok) { v.error = (r.body && r.body.error) || 'The portfolio could not be read.'; return; }
        v.error = '';
        v.changed = r.changed || {};
        v.portfolio = r.body;
      };
      store.onChange(screen, read);
      bus.on('project-section', screen, (d) => { if (d && d.id === v.id) v.section = M.section(d.tab); });
      await read();
      const p = v.portfolio && M.project(v.portfolio, v.id);
      if (p && !v.name) bus.rename(screen, p.name);
    }
  }

  return loadChain;
});
