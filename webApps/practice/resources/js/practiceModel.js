define(['resources/js/fmt'], function (fmt) {
  'use strict';

  // Oracle Practice's model: everything the screens show, worked out from the portfolio (resources/data/practice.json,
  // with the status changes kept on this PC already applied by practiceStore). Pure: no DOM, no VB, no storage — the
  // pages' modules and the chains call it, and tests/model.test.js runs it in plain Node.
  //
  // A portfolio: { modules: { GL: 'General Ledger' }, projects: [project], kb: [article] }
  // A project:   { id, name, client, phase, rag, progress, goLive, lead, pods, summary, modules: [[code, pct]],
  //                setups: [{ id, m, task, st, owner }], flows: [{ id, name, area, st }],
  //                uat: [{ id, title, m, st, tester }], raid: [{ id, t, title, m, sev, owner, st, due }],
  //                milestones: [[name, done]] }

  // ── the words for each status, and the tone (colour) it is shown in ──
  var RAG = {
    green: { label: 'On track', tone: 'green' },
    amber: { label: 'Watch', tone: 'amber' },
    red: { label: 'At risk', tone: 'red' }
  };
  var SETUP = { done: { label: 'Done', tone: 'green' }, wip: { label: 'In progress', tone: 'amber' }, todo: { label: 'Not started', tone: 'grey' }, blocked: { label: 'Blocked', tone: 'red' } };
  var UAT = { pass: { label: 'Pass', tone: 'green' }, fail: { label: 'Fail', tone: 'red' }, blocked: { label: 'Blocked', tone: 'amber' }, notrun: { label: 'Not run', tone: 'grey' } };
  var FLOW = { approved: { label: 'Approved', tone: 'green' }, review: { label: 'In review', tone: 'amber' }, draft: { label: 'Draft', tone: 'grey' } };
  var RAID = { risk: { label: 'Risk', tone: 'red' }, issue: { label: 'Issue', tone: 'amber' }, action: { label: 'Action', tone: 'accent' }, decision: { label: 'Decision', tone: 'green' } };
  var SEV = { high: { label: 'High', tone: 'red', rank: 0 }, med: { label: 'Medium', tone: 'amber', rank: 1 }, low: { label: 'Low', tone: 'grey', rank: 2 } };
  var RAID_ST = { open: { label: 'Open', tone: 'amber' }, closed: { label: 'Closed', tone: 'green' } };
  var RAG_RANK = { red: 0, amber: 1, green: 2 };
  // what a status can be changed to on the project's tabs (the select boxes), in order
  var CHOICES = {
    setups: ['todo', 'wip', 'blocked', 'done'].map(function (k) { return { value: k, label: SETUP[k].label }; }),
    uat: ['notrun', 'pass', 'fail', 'blocked'].map(function (k) { return { value: k, label: UAT[k].label }; }),
    raid: ['open', 'closed'].map(function (k) { return { value: k, label: RAID_ST[k].label }; })
  };
  var DAY = 86400000;

  function list(x) { return Array.isArray(x) ? x : []; }
  function projects(pf) { return list(pf && pf.projects); }
  function moduleName(pf, code) { return (pf && pf.modules && pf.modules[code]) || code || ''; }
  function pct(arr, fn) {
    var a = list(arr);
    if (!a.length) return 0;
    var n = a.filter(fn).length;
    return Math.round((n / a.length) * 100);
  }
  /** green / amber / red for a percentage: at least `good` is green, at least `fair` amber. */
  function toneOf(p, good, fair) { return p >= good ? 'green' : (p >= fair ? 'amber' : 'red'); }

  // ── a project's figures ──
  function setupPct(p) { return pct(p && p.setups, function (s) { return s.st === 'done'; }); }
  function uatRun(p) { return list(p && p.uat).filter(function (u) { return u.st !== 'notrun'; }); }
  function uatPct(p) { var run = uatRun(p); return run.length ? pct(run, function (u) { return u.st === 'pass'; }) : 0; }
  function uatCounts(p) {
    var c = { pass: 0, fail: 0, blocked: 0, notrun: 0, total: 0 };
    list(p && p.uat).forEach(function (u) { if (c[u.st] !== undefined) c[u.st]++; c.total++; });
    return c;
  }
  function isOpenRisk(r) { return (r.t === 'risk' || r.t === 'issue') && r.st === 'open'; }
  function openRisks(p) { return list(p && p.raid).filter(isOpenRisk).length; }
  function daysTo(v, now) {
    var d = fmt.dayMs(v);
    return d == null ? null : Math.round((d - fmt.today(now)) / DAY);
  }
  function overdue(r, now) { var n = daysTo(r.due, now); return r.st === 'open' && n !== null && n < 0; }

  /**
   * The health signal: what the project's own figures say its RAG should be, beside the RAG it is declared at, with the
   * reasons in words. A project declared green whose signals say amber or red is the one to look at first.
   *   high-severity open risk/issue +2 · medium +1 · each overdue RAID item +1 · blocked setup task +1
   *   UAT pass rate under 60% (3+ run) +2, under 80% +1 · go-live within 90 days with setup under 80% +2
   *   score 5+ red, 2+ amber, else green
   */
  function signals(p, now) {
    var reasons = [];
    var score = 0;
    var raid = list(p && p.raid);
    var high = raid.filter(function (r) { return isOpenRisk(r) && r.sev === 'high'; }).length;
    var med = raid.filter(function (r) { return isOpenRisk(r) && r.sev === 'med'; }).length;
    if (high) { score += 2 * high; reasons.push(high + ' high-severity risk' + (high === 1 ? '' : 's') + ' or issue' + (high === 1 ? '' : 's') + ' open'); }
    if (med) { score += med; reasons.push(med + ' medium risk' + (med === 1 ? '' : 's') + ' open'); }
    var late = raid.filter(function (r) { return overdue(r, now); }).length;
    if (late) { score += late; reasons.push(late + ' RAID item' + (late === 1 ? '' : 's') + ' past due'); }
    var blocked = list(p && p.setups).filter(function (s) { return s.st === 'blocked'; }).length;
    if (blocked) { score += blocked; reasons.push(blocked + ' setup task' + (blocked === 1 ? '' : 's') + ' blocked'); }
    var run = uatRun(p).length;
    var up = uatPct(p);
    if (run >= 3 && up < 60) { score += 2; reasons.push('UAT pass rate ' + up + '%'); }
    else if (run >= 3 && up < 80) { score += 1; reasons.push('UAT pass rate ' + up + '%'); }
    var toGo = daysTo(p && p.goLive, now);
    var sp = setupPct(p);
    if (toGo !== null && toGo >= 0 && toGo <= 90 && sp < 80) { score += 2; reasons.push('go-live in ' + toGo + ' days with setup at ' + sp + '%'); }
    var rag = score >= 5 ? 'red' : (score >= 2 ? 'amber' : 'green');
    var declared = RAG[p && p.rag] ? p.rag : 'green';
    var differs = rag !== declared;
    var text = !differs ? 'Signals agree: ' + RAG[rag].label.toLowerCase()
      : 'Signals say ' + RAG[rag].label.toLowerCase() + ', declared ' + RAG[declared].label.toLowerCase();
    var worse = RAG_RANK[rag] < RAG_RANK[declared];
    return { rag: rag, label: RAG[rag].label, score: score, reasons: reasons, declared: declared, differs: differs, worse: worse, text: text,
      icon: !differs ? 'oj-ux-ico-check-circle' : (worse ? 'oj-ux-ico-warning' : 'oj-ux-ico-information'),
      why: reasons.length ? reasons.join(' · ') : 'Nothing open against it' };
  }

  /** What a project card shows (the dashboard and Projects). */
  function card(p, now) {
    var sig = signals(p, now);
    var rag = RAG[p.rag] ? p.rag : 'green';
    return {
      id: p.id, name: p.name, client: p.client, phase: p.phase, rag: rag, ragLabel: RAG[rag].label, progress: Number(p.progress) || 0,
      goLive: fmt.date(p.goLive), lead: p.lead, setup: setupPct(p), uat: uatPct(p), open: openRisks(p),
      signal: sig, signalClass: 'op-signal op-signal--' + sig.rag + (sig.differs ? ' op-signal--differs' : '') + (sig.worse ? ' op-signal--worse' : ''),
      cls: 'op-pcard op-pcard--' + rag
    };
  }

  function byHealth(list0) {
    return list(list0).slice().sort(function (a, b) {
      return (RAG_RANK[a.rag] - RAG_RANK[b.rag]) || String(a.name).localeCompare(String(b.name));
    });
  }

  /** The dashboard's four figures, each opening the screen it summarises. */
  function kpis(pf) {
    var ps = projects(pf);
    var n = ps.length;
    var clients = {};
    ps.forEach(function (p) { clients[p.client] = true; });
    var avgSetup = n ? Math.round(ps.reduce(function (a, p) { return a + setupPct(p); }, 0) / n) : 0;
    var all = [];
    ps.forEach(function (p) { all = all.concat(list(p.uat)); });
    var run = all.filter(function (u) { return u.st !== 'notrun'; });
    var pass = run.length ? Math.round((run.filter(function (u) { return u.st === 'pass'; }).length / run.length) * 100) : 0;
    var risks = ps.reduce(function (a, p) { return a + openRisks(p); }, 0);
    var c = Object.keys(clients).length;
    return [
      { key: 'projects', label: 'Active projects', value: String(n), note: 'across ' + c + ' client' + (c === 1 ? '' : 's'), tone: 'accent' },
      { key: 'setups', label: 'Avg setup complete', value: avgSetup + '%', note: 'module setup tasks done', tone: toneOf(avgSetup, 75, 50) },
      { key: 'uat', label: 'UAT pass rate', value: pass + '%', note: run.length + ' of ' + all.length + ' scripts run', tone: toneOf(pass, 80, 60) },
      { key: 'attention', label: 'Open risks & issues', value: String(risks), note: 'needing attention', tone: risks === 0 ? 'green' : (risks <= 3 ? 'amber' : 'red') }
    ];
  }

  // ── Lessons that find you: the knowledge base articles that bear on a risk, an issue or a failing script ──
  var STOP = {};
  ('a an and are as at be by for from has have in into is it its not of on or the to was with when then than this that these those ' +
    'all any each every one two three via per after before only also out up down off over under create run use used using your our').split(' ').forEach(function (w) { STOP[w] = true; });
  // modules that share a vocabulary (SCM Common holds the foundations of Inventory, Purchasing and Order Management)
  var MIN_SCORE = 5;
  var FAMILY = { SCM: ['INV', 'PO', 'OM', 'COST', 'LC'], INV: ['SCM'], PO: ['SCM'], OM: ['SCM'], COST: ['SCM'], LC: ['SCM'], HCM: ['PAY'], PAY: ['HCM'] };

  /** The words of a text worth matching on: lower case, four letters and more, no stop words. */
  function words(text) {
    var out = [];
    String(text || '').toLowerCase().split(/[^a-z0-9]+/).forEach(function (w) {
      if (w.length >= 4 && !STOP[w] && out.indexOf(w) === -1) out.push(w);
    });
    return out;
  }
  /** Two words match when one starts the other ("order" / "orders", "ship" / "shipped"). */
  function same(a, b) { return a === b || (a.length >= 4 && b.indexOf(a) === 0) || (b.length >= 4 && a.indexOf(b) === 0); }
  function bodyText(a) {
    return list(a && a.body).map(function (b) { return Array.isArray(b[1]) ? b[1].join(' ') : String(b[1] || ''); }).join(' ');
  }

  /**
   * The articles that bear on an item ({ title, m } — a RAID item, a UAT script or a setup task), best first.
   * Its words matched in an article's title or tags count 3, in its text 1; the same module counts 2, a related one 1.
   * An article needs a matching word to count at all (a module alone is not a lesson), and 5 points to be offered: a
   * word or two met in passing in an article's text is not a lesson either.
   */
  function related(pf, item, limit) {
    var mine = words(item && (item.title || item.task));
    var m = item && item.m;
    var out = [];
    list(pf && pf.kb).forEach(function (a) {
      var head = words(a.title + ' ' + list(a.tags).join(' '));
      var body = words(bodyText(a));
      var hits = [];
      var score = 0;
      mine.forEach(function (w) {
        if (head.some(function (h) { return same(w, h); })) { score += 3; hits.push(w); }
        else if (body.some(function (h) { return same(w, h); })) { score += 1; hits.push(w); }
      });
      if (!hits.length) return;
      if (m && a.module === m) score += 2;
      else if (m && list(FAMILY[m]).indexOf(a.module) !== -1) score += 1;
      if (score >= MIN_SCORE) out.push({ id: a.id, title: a.title, cat: a.cat, module: a.module, score: score, because: hits });
    });
    return out.sort(function (x, y) { return y.score - x.score || x.title.localeCompare(y.title); }).slice(0, limit || 3);
  }

  /** Across the practice: open risks and issues, most severe first, then the soonest due; each with the lessons for it. */
  function attention(pf, now, limit) {
    var out = [];
    projects(pf).forEach(function (p) {
      list(p.raid).forEach(function (r) {
        if (!isOpenRisk(r)) return;
        var n = daysTo(r.due, now);
        var help = related(pf, r, 2);
        out.push({
          key: p.id + '/' + r.id, project: p.id, projectName: p.name, id: r.id, title: r.title, owner: r.owner,
          type: RAID[r.t].label, typeTone: RAID[r.t].tone, sev: r.sev, sevLabel: (SEV[r.sev] || SEV.low).label, sevTone: (SEV[r.sev] || SEV.low).tone,
          due: fmt.date(r.due), dueIso: String(r.due || ''), when: n === null ? '' : (n < 0 ? (-n) + ' days late' : fmt.relative(r.due, now)), late: n !== null && n < 0,
          help: help, helpText: help.length ? help[0].title : ''
        });
      });
    });
    out.sort(function (a, b) {
      return ((SEV[a.sev] || SEV.low).rank - (SEV[b.sev] || SEV.low).rank) || a.dueIso.localeCompare(b.dueIso);
    });
    return out.slice(0, limit || 8);
  }

  // ── a project's tabs ──
  function overview(pf, p, now) {
    var c = uatCounts(p);
    var sp = setupPct(p);
    var up = uatPct(p);
    var open = openRisks(p);
    var done = list(p.setups).filter(function (s) { return s.st === 'done'; }).length;
    return {
      kpis: [
        { key: 'overall', label: 'Overall', value: (Number(p.progress) || 0) + '%', note: p.phase, tone: (RAG[p.rag] || RAG.green).tone },
        { key: 'setups', label: 'Setup complete', value: sp + '%', note: done + ' of ' + list(p.setups).length + ' tasks', tone: toneOf(sp, 75, 50) },
        { key: 'uat', label: 'UAT pass rate', value: up + '%', note: (c.total - c.notrun) + ' of ' + c.total + ' run', tone: c.total ? toneOf(up, 80, 60) : 'grey' },
        { key: 'raid', label: 'Open risks & issues', value: String(open), note: 'of ' + list(p.raid).length + ' RAID items', tone: open === 0 ? 'green' : (open <= 2 ? 'amber' : 'red') }
      ],
      modules: list(p.modules).map(function (m) {
        return { code: m[0], name: moduleName(pf, m[0]), pct: Number(m[1]) || 0, tone: toneOf(Number(m[1]) || 0, 80, 50) };
      }),
      milestones: list(p.milestones).map(function (m, i) { return { key: i + ':' + m[0], name: m[0], done: !!m[1] }; }),
      signal: signals(p, now),
      lessons: lessons(pf, p)
    };
  }

  /** The lessons for a project: articles bearing on its open risks/issues and its failing or blocked scripts, each once. */
  function lessons(pf, p) {
    var seen = {};
    var out = [];
    var items = list(p.raid).filter(isOpenRisk).map(function (r) { return { title: r.title, m: r.m, ref: r.id }; })
      .concat(list(p.uat).filter(function (u) { return u.st === 'fail' || u.st === 'blocked'; }).map(function (u) { return { title: u.title, m: u.m, ref: u.id }; }));
    items.forEach(function (it) {
      related(pf, it, 2).forEach(function (a) {
        if (seen[a.id]) { seen[a.id].refs.push(it.ref); seen[a.id].score = Math.max(seen[a.id].score, a.score); return; }
        var row = { id: a.id, title: a.title, cat: a.cat, refs: [it.ref], score: a.score };
        seen[a.id] = row;
        out.push(row);
      });
    });
    return out.sort(function (a, b) { return b.score - a.score || a.title.localeCompare(b.title); }).slice(0, 4)
      .map(function (r) { return Object.assign(r, { forText: 'for ' + r.refs.join(', ') }); });
  }

  /** The Setups tab: the tasks by module, each module with how many are done. */
  function setupGroups(pf, p) {
    var by = {};
    var order = [];
    list(p.setups).forEach(function (s) {
      if (!by[s.m]) { by[s.m] = []; order.push(s.m); }
      by[s.m].push(Object.assign({}, s, { label: (SETUP[s.st] || SETUP.todo).label, tone: (SETUP[s.st] || SETUP.todo).tone }));
    });
    return order.map(function (m) {
      var items = by[m];
      var done = items.filter(function (s) { return s.st === 'done'; }).length;
      return { m: m, name: moduleName(pf, m), done: done, total: items.length, count: done + '/' + items.length + ' done', items: items };
    });
  }

  function flows(p) {
    return list(p.flows).map(function (f) { return Object.assign({}, f, { label: (FLOW[f.st] || FLOW.draft).label, tone: (FLOW[f.st] || FLOW.draft).tone }); });
  }

  function uatRows(pf, p) {
    return list(p.uat).map(function (u) {
      return Object.assign({}, u, { module: moduleName(pf, u.m), label: (UAT[u.st] || UAT.notrun).label, tone: (UAT[u.st] || UAT.notrun).tone,
        help: (u.st === 'fail' || u.st === 'blocked') ? related(pf, u, 1) : [] });
    });
  }
  function uatSummary(p) {
    var c = uatCounts(p);
    var up = uatPct(p);
    return { pct: up, tone: c.total ? toneOf(up, 80, 60) : 'grey', text: up + '% · ' + c.pass + ' pass / ' + c.fail + ' fail / ' + c.blocked + ' blocked / ' + c.notrun + ' not run' };
  }

  function raidRows(pf, p, now) {
    return list(p.raid).map(function (r) {
      var t = RAID[r.t] || RAID.action;
      var s = SEV[r.sev] || SEV.low;
      return Object.assign({}, r, { type: t.label, typeTone: t.tone, sevLabel: s.label, sevTone: s.tone, dueText: fmt.date(r.due), late: overdue(r, now),
        stLabel: (RAID_ST[r.st] || RAID_ST.open).label, help: isOpenRisk(r) ? related(pf, r, 1) : [] });
    });
  }

  /** The project tab's sections, with how many items each holds. */
  function sections(p) {
    return [
      { key: 'overview', label: 'Overview', count: '' },
      { key: 'setups', label: 'Setups', count: String(list(p.setups).length) },
      { key: 'flows', label: 'Flows', count: String(list(p.flows).length) },
      { key: 'uat', label: 'UAT', count: String(list(p.uat).length) },
      { key: 'raid', label: 'RAID', count: String(list(p.raid).length) }
    ];
  }
  var SECTION_KEYS = ['overview', 'setups', 'flows', 'uat', 'raid'];
  function section(k) { return SECTION_KEYS.indexOf(k) !== -1 ? k : 'overview'; }

  // ── across all projects ──
  function rollupSetups(pf) {
    return byHealth(projects(pf)).map(function (p) {
      var blocked = list(p.setups).filter(function (s) { return s.st === 'blocked'; }).length;
      return { id: p.id, name: p.name, rag: p.rag, pct: setupPct(p), tone: toneOf(setupPct(p), 75, 50),
        sub: list(p.modules).map(function (m) { return m[0]; }).join(' · ') + (blocked ? ' · ' + blocked + ' blocked' : '') };
    });
  }
  function rollupUat(pf) {
    return byHealth(projects(pf)).map(function (p) {
      var c = uatCounts(p);
      var run = c.total - c.notrun;
      return { id: p.id, name: p.name, rag: p.rag, pct: uatPct(p), pctText: run ? uatPct(p) + '%' : '—', tone: run ? toneOf(uatPct(p), 80, 60) : 'grey',
        sub: c.total ? run + ' of ' + c.total + ' run · ' + c.fail + ' failing' : 'No UAT scripts yet' };
    });
  }
  /** Across the practice: the scripts failing or blocked, each with the lesson that bears on it. */
  function failing(pf) {
    var out = [];
    byHealth(projects(pf)).forEach(function (p) {
      list(p.uat).filter(function (u) { return u.st === 'fail' || u.st === 'blocked'; }).forEach(function (u) {
        var help = related(pf, u, 1);
        out.push({ key: p.id + '/' + u.id, project: p.id, projectName: p.name, id: u.id, title: u.title, module: moduleName(pf, u.m), tester: u.tester,
          label: UAT[u.st].label, tone: UAT[u.st].tone, help: help });
      });
    });
    return out;
  }
  /** The modules across the practice: how far each is set up, over every project that has it in scope. */
  function moduleHeat(pf) {
    var by = {};
    projects(pf).forEach(function (p) {
      list(p.modules).forEach(function (m) {
        var x = by[m[0]] || (by[m[0]] = { code: m[0], name: moduleName(pf, m[0]), sum: 0, n: 0 });
        x.sum += Number(m[1]) || 0;
        x.n++;
      });
    });
    return Object.keys(by).map(function (k) {
      var x = by[k];
      var avg = Math.round(x.sum / x.n);
      return { code: x.code, name: x.name, pct: avg, projects: x.n, tone: toneOf(avg, 80, 50), note: x.n + ' project' + (x.n === 1 ? '' : 's') };
    }).sort(function (a, b) { return a.pct - b.pct || a.name.localeCompare(b.name); });
  }

  // ── the knowledge base ──
  function kbCats(pf, cat) {
    var kb = list(pf && pf.kb);
    var cats = ['All'];
    kb.forEach(function (a) { if (cats.indexOf(a.cat) === -1) cats.push(a.cat); });
    return cats.map(function (c) {
      return { key: c, label: c, count: c === 'All' ? kb.length : kb.filter(function (a) { return a.cat === c; }).length, on: c === (cat || 'All') };
    });
  }
  function kbList(pf, cat, text) {
    var ws = String(text || '').toLowerCase().split(/\s+/).filter(Boolean);
    return list(pf && pf.kb).filter(function (a) {
      if (cat && cat !== 'All' && a.cat !== cat) return false;
      var hay = (a.title + ' ' + a.cat + ' ' + moduleName(pf, a.module) + ' ' + list(a.tags).join(' ') + ' ' + bodyText(a)).toLowerCase();
      return ws.every(function (w) { return hay.indexOf(w) !== -1; });
    }).map(function (a) {
      var first = list(a.body).filter(function (b) { return b[0] === 'p'; })[0];
      return { id: a.id, title: a.title, cat: a.cat, module: moduleName(pf, a.module), excerpt: first ? first[1] : '', meta: a.author + ' · updated ' + fmt.date(a.updated) };
    });
  }
  function article(pf, id) { return list(pf && pf.kb).filter(function (a) { return a.id === id; })[0] || null; }
  /** An article's body as blocks to draw: p, h (a heading), code, ul, ol. */
  function blocks(a) {
    return list(a && a.body).map(function (b, i) {
      var items = Array.isArray(b[1]) ? b[1].map(function (t, j) { return { key: i + '-' + j, text: t }; }) : [];
      return { key: String(i), type: b[0], text: Array.isArray(b[1]) ? '' : String(b[1] || ''), items: items };
    });
  }
  /** Where an article applies: the projects with its module in scope (SCM Common: every SCM project). */
  function usedOn(pf, a) {
    if (!a) return [];
    return projects(pf).filter(function (p) {
      return list(p.modules).some(function (m) { return m[0] === a.module || (a.module === 'SCM' && list(FAMILY.SCM).indexOf(m[0]) !== -1); });
    }).map(function (p) { return { id: p.id, name: p.name, rag: p.rag }; });
  }
  /** Articles like this one: the same module or shared tags. */
  function seeAlso(pf, a) {
    if (!a) return [];
    return list(pf && pf.kb).filter(function (b) { return b.id !== a.id; }).map(function (b) {
      var shared = list(b.tags).filter(function (t) { return list(a.tags).indexOf(t) !== -1; }).length;
      return { id: b.id, title: b.title, cat: b.cat, score: shared * 2 + (b.module === a.module ? 1 : 0) };
    }).filter(function (b) { return b.score > 0; }).sort(function (x, y) { return y.score - x.score || x.title.localeCompare(y.title); }).slice(0, 3);
  }
  /** Where the practice has hit what an article is about: open risks/issues and failing scripts it bears on. */
  function seenIn(pf, a) {
    if (!a) return [];
    var out = [];
    projects(pf).forEach(function (p) {
      var items = list(p.raid).filter(isOpenRisk).map(function (r) { return { title: r.title, m: r.m, ref: r.id, kind: 'raid' }; })
        .concat(list(p.uat).filter(function (u) { return u.st === 'fail' || u.st === 'blocked'; }).map(function (u) { return { title: u.title, m: u.m, ref: u.id, kind: 'uat' }; }));
      items.forEach(function (it) {
        if (related(pf, it, 5).some(function (r) { return r.id === a.id; })) {
          out.push({ key: p.id + '/' + it.ref, project: p.id, projectName: p.name, ref: it.ref, title: it.title, section: it.kind });
        }
      });
    });
    return out;
  }

  // ── the search box: projects, setups, flows, UAT scripts and articles, as the prototype's global search ──
  var GROUP_ORDER = ['Projects', 'Setups', 'Flows', 'UAT', 'Knowledge base'];
  function index(pf) {
    var idx = [];
    projects(pf).forEach(function (p) {
      var open = { record: 'project', params: { id: p.id, name: p.name } };
      idx.push({ group: 'Projects', icon: 'oj-ux-ico-folder', label: p.name, sub: p.client + ' · ' + p.phase, open: open, hay: p.name + ' ' + p.client + ' ' + p.phase + ' ' + p.lead });
      list(p.setups).forEach(function (s) {
        idx.push({ group: 'Setups', icon: 'oj-ux-ico-clipboard-list', label: s.task, sub: p.name, open: { record: 'project', params: { id: p.id, name: p.name, tab: 'setups' } },
          hay: s.task + ' ' + p.name + ' ' + moduleName(pf, s.m) + ' ' + s.owner });
      });
      list(p.flows).forEach(function (f) {
        idx.push({ group: 'Flows', icon: 'oj-ux-ico-network-flow-diagram', label: f.name, sub: p.name + ' · ' + f.id, open: { record: 'project', params: { id: p.id, name: p.name, tab: 'flows' } },
          hay: f.name + ' ' + f.area + ' ' + p.name });
      });
      list(p.uat).forEach(function (u) {
        idx.push({ group: 'UAT', icon: 'oj-ux-ico-check-circle', label: u.title, sub: p.name + ' · ' + u.id, open: { record: 'project', params: { id: p.id, name: p.name, tab: 'uat' } },
          hay: u.title + ' ' + u.id + ' ' + p.name + ' ' + moduleName(pf, u.m) });
      });
    });
    list(pf && pf.kb).forEach(function (a) {
      idx.push({ group: 'Knowledge base', icon: 'oj-ux-ico-book', label: a.title, sub: a.cat + ' · ' + moduleName(pf, a.module), open: { record: 'article', params: { id: a.id, title: a.title } },
        hay: a.title + ' ' + a.cat + ' ' + list(a.tags).join(' ') + ' ' + moduleName(pf, a.module) });
    });
    idx.forEach(function (x) { x.hay = x.hay.toLowerCase(); });
    return idx;
  }
  /** Every word typed must be found; the matches by group, in the prototype's order, at most `per` a group. */
  function search(pf, text, per) {
    var ws = String(text || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!ws.length) return [];
    var hits = index(pf).filter(function (x) { return ws.every(function (w) { return x.hay.indexOf(w) !== -1; }); });
    return GROUP_ORDER.map(function (g) {
      var all = hits.filter(function (h) { return h.group === g; });
      return { group: g, count: all.length, items: all.slice(0, per || 6) };
    }).filter(function (g) { return g.count > 0; });
  }

  // ── status changes kept on this PC (practiceStore keeps them; this applies them) ──
  /** The key a change is kept under: kind (setups | uat | raid), project, item. */
  function editKey(kind, projectId, itemId) { return kind + ':' + projectId + ':' + itemId; }
  var FIELD_OK = { setups: SETUP, uat: UAT, raid: RAID_ST };
  /** The portfolio with the changes applied (a copy; unknown or stale changes are left out). */
  function applyEdits(pf, edits) {
    var e = edits || {};
    var out = JSON.parse(JSON.stringify(pf || {}));
    projects(out).forEach(function (p) {
      ['setups', 'uat', 'raid'].forEach(function (kind) {
        list(p[kind]).forEach(function (it) {
          var v = e[editKey(kind, p.id, it.id)];
          if (v && FIELD_OK[kind][v]) it.st = v;
        });
      });
    });
    return out;
  }
  /** How many of the changes still apply to the portfolio, and still differ from it. */
  function editCount(pf, edits) {
    var n = 0;
    var e = edits || {};
    projects(pf).forEach(function (p) {
      ['setups', 'uat', 'raid'].forEach(function (kind) {
        list(p[kind]).forEach(function (it) { var v = e[editKey(kind, p.id, it.id)]; if (v && v !== it.st && FIELD_OK[kind][v]) n++; });
      });
    });
    return n;
  }

  /** The items changed here: { key: the shipped status } for each change that still applies and differs. */
  function changed(pf, edits) {
    var out = {};
    var e = edits || {};
    projects(pf).forEach(function (p) {
      ['setups', 'uat', 'raid'].forEach(function (kind) {
        list(p[kind]).forEach(function (it) {
          var k = editKey(kind, p.id, it.id);
          var v = e[k];
          if (v && v !== it.st && FIELD_OK[kind][v]) out[k] = it.st;
        });
      });
    });
    return out;
  }

  function project(pf, id) { return projects(pf).filter(function (p) { return p.id === id; })[0] || null; }

  return {
    RAG: RAG, SETUP: SETUP, UAT: UAT, FLOW: FLOW, RAID: RAID, SEV: SEV, RAID_ST: RAID_ST, CHOICES: CHOICES, SECTION_KEYS: SECTION_KEYS,
    moduleName: moduleName, toneOf: toneOf,
    setupPct: setupPct, uatPct: uatPct, uatCounts: uatCounts, openRisks: openRisks, signals: signals,
    card: card, byHealth: byHealth, kpis: kpis, words: words, related: related, attention: attention,
    overview: overview, lessons: lessons, setupGroups: setupGroups, flows: flows, uatRows: uatRows, uatSummary: uatSummary, raidRows: raidRows,
    sections: sections, section: section,
    rollupSetups: rollupSetups, rollupUat: rollupUat, failing: failing, moduleHeat: moduleHeat,
    kbCats: kbCats, kbList: kbList, article: article, blocks: blocks, usedOn: usedOn, seeAlso: seeAlso, seenIn: seenIn,
    index: index, search: search, GROUP_ORDER: GROUP_ORDER,
    editKey: editKey, applyEdits: applyEdits, editCount: editCount, changed: changed, project: project
  };
});
