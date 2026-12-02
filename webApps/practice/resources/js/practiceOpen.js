define(['resources/js/shellBus'], function (bus) {
  'use strict';

  // Opening things from any screen, in the shell's tabs (shellBus): a project — on a section of it (a setup task opens
  // its Setups, a failing script its UAT) — an article, a screen. A project's tab already open moves to the section asked
  // for (its page listens to 'project-section').
  function project(id, name, tab) {
    if (!id) return;
    bus.open({ record: 'project', params: { id: String(id), name: String(name || ''), tab: String(tab || '') } });
    if (tab) bus.emit('project-section', { id: String(id), tab: String(tab) });
  }
  function article(id, title) {
    if (!id) return;
    bus.open({ record: 'article', params: { id: String(id), title: String(title || '') } });
  }
  function screen(navId) { if (navId) bus.open({ navId: String(navId) }); }

  return { project: project, article: article, screen: screen };
});
