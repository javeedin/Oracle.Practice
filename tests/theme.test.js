/*
 * Your colours (webApps/practice/resources/js/theme.js, Build.Rite's theme.js): Practice navy first and the default,
 * Build.Rite's themes kept, the menu dark / light / all light, a choice made valid, kept on this computer and shown on
 * the page's root — and every theme has its colours in a stylesheet.
 *
 * Run:  node tests/theme.test.js
 */
'use strict';

const fs = require('fs');
const path = require('path');
const H = require('./_harness');

const T = H.makeAsserter();
const TH = H.amd('resources/js/theme');
const css = ['next.css', 'practice.css'].map((f) => fs.readFileSync(path.join(H.APP, 'resources', 'css', f), 'utf8')).join('\n');

T.section('the themes');
T.eq('Practice navy first, then Build.Rite\'s', TH.THEMES.map((t) => t.id).join(), 'navy,teal,industry,smoky,slate,forest,ember');
T.check('the default: Practice navy, a dark menu', TH.DEFAULT.theme === 'navy' && TH.DEFAULT.menu === 'dark');
T.check('every theme but the base (teal, in :root) has its colours in a stylesheet', TH.THEMES.filter((t) => t.id !== 'teal').every((t) => css.indexOf('html[data-nx-theme="' + t.id + '"]') !== -1));
T.check('the menu: dark, light, all light', TH.MENUS.map((m) => m.id).join() === 'dark,light,all');

T.section('a choice');
T.eq('an unknown theme or menu falls back', JSON.stringify(TH.normal({ theme: 'pink', menu: 'neon' })), JSON.stringify({ theme: 'navy', menu: 'dark' }));
const win = { localStorage: H.memoryStorage() };
T.check('kept on this computer under Oracle Practice\'s own key', TH.save({ theme: 'forest', menu: 'light' }, win) && JSON.parse(win.localStorage.getItem('practice:theme')).theme === 'forest');
T.eq('read back', JSON.stringify(TH.load(win)), JSON.stringify({ theme: 'forest', menu: 'light' }));
T.eq('nothing kept: the default', TH.load({ localStorage: H.memoryStorage() }).theme, 'navy');
T.check('a browser that will not keep it: false, no throw', TH.save({ theme: 'teal' }, { localStorage: { setItem: () => { throw new Error('quota'); } } }) === false);
const attrs = {};
TH.apply({ theme: 'ember', menu: 'all' }, { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } });
T.check('shown on the page\'s root', attrs['data-nx-theme'] === 'ember' && attrs['data-nx-menu'] === 'all');
T.check('a swatch: the menu\'s colour, then the page head\'s', /#0c2340 0 46%, #1f4f8f 46% 100%/.test(TH.swatch(TH.THEMES[0]).background));
T.report();
