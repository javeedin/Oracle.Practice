define(['vb/action/actionChain'], (ActionChain) => {
  'use strict';

  // A field typed in (the projects' filter).
  const FIELDS = ['fText'];
  class setChain extends ActionChain {
    async run(context, { field, value }) {
      if (FIELDS.indexOf(field) === -1) return;
      context.$page.variables[field] = String(value || '');
    }
  }
  return setChain;
});
