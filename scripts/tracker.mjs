#!/usr/bin/env node
// Feature tracker for team-skill.
// Keeps trackers/<feature>/data.json and rebuilds trackers/<feature>/index.html after every change.
// No dependencies. Node 18 or newer.
//
//   node tracker.mjs init    <featureDir> --title "Invoice PDF export" --branch feature/invoice-pdf-export [--design <link>] [--no-screens] [--critical]
//   node tracker.mjs set     <featureDir> step=plan fixRound=1 gates.qa=pass tasks.total=9 "waitingFor=your merge"
//                            waitingFor is shown as "Waiting for <value>". Use: your plan approval, your merge, your decision. Empty to clear.
//                            gates.<name> is one of: idle, running, pass, fail, skipped. Names: review, security, qa, design, audit.
//   node tracker.mjs event   <featureDir> --agent "Planner" --text "Spec with 7 criteria" [--kind info|good|bad|you] [--commit <hash>]
//   node tracker.mjs finding <featureDir> --gate security --severity HIGH --owner backend-dev --where path:line --text "..."
//   node tracker.mjs fixed   <featureDir> --id F1 [--commit <hash>]
//   node tracker.mjs resolve <featureDir> --id F1 --as accepted|dismissed [--note "why"]
//                            closes a finding the Tech Lead accepted or dismissed. It no longer shows as Open.
//   node tracker.mjs commits <featureDir>          reads git history of the feature branch
//   node tracker.mjs rehash  <featureDir> [--base <ref>]
//                            run after a rebase. Matches the new commits to the old ones by message and
//                            updates the commit list, the log and the fixed findings. Base defaults to
//                            the merge base with development.
//   node tracker.mjs tokens  <featureDir> --step build --agent backend-dev --in 42000 --out 6000
//                            records tokens an agent used. Give --in and --out, or one number with --total.
//                            Add --note "text" if useful. Totals show in the HTML tracker and in status.
//                            "set <dir> budget=1500000" stores the token budget. 0 means no limit.
//   node tracker.mjs tokens  <featureDir>          with no --step, prints the totals and the share of the budget
//   node tracker.mjs build   <featureDir>
//   node tracker.mjs index   <trackersDir> [--worktrees .worktrees]
//                            rebuilds the page that lists every feature. With --worktrees it also
//                            reads <worktrees>/*/trackers, where features in progress keep theirs.
//
// Other fields set with "set": prUrl=<link>, risk=routine|risky, tasks.done, tasks.total,
// criteria.proven, criteria.total, tests.unit, tests.browser, tests.security, tests.failed.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve, basename, relative, sep } from 'node:path';
import { execFileSync } from 'node:child_process';

const STEPS = [['intake', 'Intake'], ['understand', 'Understand'], ['plan', 'Plan'], ['build', 'Build'], ['verify', 'Verify'], ['audit', 'Audit + PR']];
const GATES = [['review', 'Code review'], ['security', 'Security'], ['qa', 'QA browser tests'], ['design', 'Design QA'], ['audit', 'Tech Lead audit']];
const STEP_LABEL = { ...Object.fromEntries(STEPS), fix: 'Fix loop', done: 'Done', stopped: 'Stopped' };

// ---------- arguments ----------
function parseArgs(argv) {
  const flags = {}, pairs = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const key = arg.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) flags[key] = true;
      else { flags[key] = next; i++; }
    } else if (/^[\w.]+=/.test(arg)) {
      const at = arg.indexOf('=');
      pairs[arg.slice(0, at)] = arg.slice(at + 1);
    } else rest.push(arg);
  }
  return { flags, pairs, rest };
}

function fail(message) { console.error('tracker: ' + message); process.exit(1); }

// ---------- data ----------
const dataPath = dir => join(dir, 'data.json');

function load(dir) {
  if (!existsSync(dataPath(dir))) fail('no data.json in ' + dir + '. Run init first.');
  return JSON.parse(readFileSync(dataPath(dir), 'utf8'));
}

function save(dir, data) {
  data.updatedAt = new Date().toISOString();
  writeFileSync(dataPath(dir), JSON.stringify(data, null, 2) + '\n', 'utf8');
  writeFileSync(join(dir, 'index.html'), renderFeature(data), 'utf8');
}

function coerce(value) {
  if (value === 'true') return true;
  if (value === 'false') return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  return value;
}

function setPath(target, path, value) {
  const keys = path.split('.');
  let node = target;
  for (const key of keys.slice(0, -1)) {
    if (typeof node[key] !== 'object' || node[key] === null) node[key] = {};
    node = node[key];
  }
  node[keys[keys.length - 1]] = value;
}

function git(cwd, args) {
  try { return execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); }
  catch { return ''; }
}

// ---------- commands ----------
function init(dir, flags) {
  if (!flags.title || !flags.branch) fail('init needs --title and --branch');
  mkdirSync(join(dir, 'docs'), { recursive: true });
  mkdirSync(join(dir, 'findings'), { recursive: true });
  mkdirSync(join(dir, 'reports'), { recursive: true });
  if (existsSync(dataPath(dir))) fail('a tracker already exists in ' + dir + '. Use resume.');
  const now = new Date().toISOString();
  const data = {
    feature: basename(resolve(dir)),
    title: String(flags.title),
    branch: String(flags.branch),
    designLink: flags.design ? String(flags.design) : '',
    hasScreens: !flags['no-screens'],
    critical: Boolean(flags.critical),
    risk: 'unknown',
    step: 'intake',
    fixRound: 0,
    waitingFor: '',
    prUrl: '',
    baseCommit: git(dir, ['rev-parse', 'HEAD']),
    createdAt: now,
    updatedAt: now,
    gates: Object.fromEntries(GATES.map(([key]) => [key, 'idle'])),
    tasks: { done: 0, total: 0 },
    criteria: { proven: 0, total: 0 },
    tests: { unit: 0, browser: 0, security: 0, failed: 0 },
    findings: [],
    commits: [],
    timeline: [{ step: 'intake', at: now }],
    events: [{ at: now, agent: 'Orchestrator', kind: 'info', text: 'Tracker created. Branch ' + flags.branch + ' cut from development', commit: '' }],
  };
  save(dir, data);
  console.log('tracker created: ' + join(dir, 'index.html'));
}

function set(dir, pairs) {
  const data = load(dir);
  for (const [path, raw] of Object.entries(pairs)) {
    const value = coerce(raw);
    if (path === 'step' && value !== data.step) data.timeline.push({ step: value, at: new Date().toISOString() });
    setPath(data, path, value);
  }
  save(dir, data);
}

function event(dir, flags) {
  if (!flags.agent || !flags.text) fail('event needs --agent and --text');
  const data = load(dir);
  data.events.push({ at: new Date().toISOString(), agent: String(flags.agent), kind: String(flags.kind || 'info'), text: String(flags.text), commit: flags.commit ? String(flags.commit).slice(0, 7) : '' });
  save(dir, data);
}

function finding(dir, flags) {
  for (const key of ['gate', 'severity', 'owner', 'text']) if (!flags[key]) fail('finding needs --' + key);
  const data = load(dir);
  const id = 'F' + (data.findings.length + 1);
  data.findings.push({ id, round: data.fixRound, gate: String(flags.gate), severity: String(flags.severity).toUpperCase(), owner: String(flags.owner), where: String(flags.where || ''), text: String(flags.text), status: 'open', commit: '' });
  save(dir, data);
  console.log(id);
}

function tokenTotals(data) {
  const entries = data.tokens || [];
  const byStep = {}, byAgent = {};
  let total = 0;
  for (const e of entries) {
    const n = e.in + e.out;
    total += n;
    byStep[e.step] = (byStep[e.step] || 0) + n;
    byAgent[e.agent] = (byAgent[e.agent] || 0) + n;
  }
  return { total, byStep, byAgent, budget: Number(data.budget || 0) };
}

function tokens(dir, flags) {
  const data = load(dir);
  if (flags.step || flags.agent || flags.in !== undefined || flags.out !== undefined || flags.total !== undefined) {
    if (!flags.step || !flags.agent) fail('tokens needs --step and --agent');
    const num_ = v => { const n = Number(v); if (!Number.isFinite(n) || n < 0) fail('token counts must be numbers of zero or more'); return Math.round(n); };
    let inN = 0, outN = 0;
    if (flags.total !== undefined) inN = num_(flags.total);
    else if (flags.in !== undefined || flags.out !== undefined) { inN = num_(flags.in ?? 0); outN = num_(flags.out ?? 0); }
    else fail('tokens needs --in and --out, or --total');
    if (!Array.isArray(data.tokens)) data.tokens = [];
    data.tokens.push({ at: new Date().toISOString(), step: String(flags.step), agent: String(flags.agent), in: inN, out: outN, note: flags.note ? String(flags.note) : '' });
    save(dir, data);
  }
  const t = tokenTotals(data);
  console.log('tokens: ' + t.total + (t.budget ? ' of ' + t.budget + ' (' + Math.round(t.total / t.budget * 100) + '%)' : ' (no budget)'));
}

function fixed(dir, flags) {
  const data = load(dir);
  const item = data.findings.find(f => f.id === flags.id);
  if (!item) fail('no finding with id ' + flags.id);
  item.status = 'fixed';
  item.commit = flags.commit ? String(flags.commit).slice(0, 7) : '';
  save(dir, data);
}

function resolveFinding(dir, flags) {
  const data = load(dir);
  const item = data.findings.find(f => f.id === flags.id);
  if (!item) fail('no finding with id ' + flags.id);
  if (!['accepted', 'dismissed'].includes(flags.as)) fail('resolve needs --as accepted or --as dismissed');
  item.status = flags.as;
  if (flags.note) item.note = String(flags.note);
  save(dir, data);
}

function rehash(dir, flags) {
  const data = load(dir);
  const base = typeof flags.base === 'string' ? flags.base : (git(dir, ['merge-base', 'HEAD', 'development']) || git(dir, ['merge-base', 'HEAD', 'origin/development']));
  if (!base) fail('rehash cannot find the base. Pass --base <ref>.');
  const log = git(dir, ['log', '--reverse', '--format=%h|%s', base + '..HEAD']);
  const fresh = new Map();
  for (const line of log.split('\n').filter(Boolean)) {
    const at = line.indexOf('|');
    fresh.set(line.slice(at + 1), line.slice(0, at));
  }
  const oldByHash = new Map(data.commits.map(c => [c.hash, c.message]));
  const swap = hash => { const message = oldByHash.get(hash); return (message && fresh.get(message)) || hash; };
  data.baseCommit = git(dir, ['rev-parse', base]);
  for (const event of data.events) if (event.commit) event.commit = swap(event.commit);
  for (const item of data.findings) if (item.commit) item.commit = swap(item.commit);
  data.commits = [];
  save(dir, data);
  commits(dir);
}

function commits(dir) {
  const data = load(dir);
  const range = data.baseCommit ? data.baseCommit + '..HEAD' : 'HEAD';
  const log = git(dir, ['log', '--reverse', '--numstat', '--format=@@%h|%an|%aI|%s', range]);
  if (!log) { save(dir, data); return; }
  const list = [];
  let current = null;
  for (const line of log.split('\n')) {
    if (line.startsWith('@@')) {
      const [hash, author, at, ...subject] = line.slice(2).split('|');
      current = { hash, author, at, message: subject.join('|'), files: 0, added: 0, removed: 0 };
      list.push(current);
    } else if (current && line.trim()) {
      const [added, removed, path] = line.split('\t');
      if (path && !path.includes('trackers/')) {
        current.files += 1;
        current.added += Number(added) || 0;
        current.removed += Number(removed) || 0;
      }
    }
  }
  const known = new Set(data.commits.map(c => c.hash));
  if (list.length === data.commits.length && list.every(c => known.has(c.hash))) {
    console.log(list.length + ' commits on the feature branch, nothing new');
    return;
  }
  // rehash empties data.commits but keeps the log events with their new hashes, so a commit that already
  // has an event is not logged a second time
  const logged = new Set(data.events.filter(e => e.kind === 'commit' && e.commit).map(e => e.commit));
  for (const commit of list) {
    if (known.has(commit.hash) || logged.has(commit.hash)) continue;
    data.events.push({ at: commit.at, agent: commit.author, kind: 'commit', text: commit.message, commit: commit.hash });
  }
  data.commits = list;
  data.events.sort((a, b) => a.at.localeCompare(b.at));
  save(dir, data);
  console.log(list.length + ' commits on the feature branch');
}

// ---------- rendering ----------
const esc = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = value => Number(value || 0).toLocaleString('en-IN');

function when(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = n => String(n).padStart(2, '0');
  return pad(date.getDate()) + '/' + pad(date.getMonth() + 1) + ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes());
}

function duration(seconds) {
  if (seconds < 60) return Math.round(seconds) + ' s';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return minutes + ' min';
  return Math.floor(minutes / 60) + ' h ' + (minutes % 60) + ' min';
}

function stepSeconds(data) {
  const totals = {};
  const closed = data.step === 'done' || data.step === 'stopped';
  data.timeline.forEach((entry, i) => {
    const next = data.timeline[i + 1];
    const end = next ? new Date(next.at) : (closed ? new Date(entry.at) : new Date(data.updatedAt));
    totals[entry.step] = (totals[entry.step] || 0) + Math.max(0, (end - new Date(entry.at)) / 1000);
  });
  return totals;
}

function statusText(data) {
  if (data.step === 'done') return ['good', 'Merged into development'];
  if (data.step === 'stopped') return ['bad', 'Stopped. Needs your decision'];
  if (data.waitingFor) return ['wait', 'Waiting for ' + data.waitingFor];
  if (data.step === 'fix') return ['run', 'Fix round ' + data.fixRound];
  const index = STEPS.findIndex(([key]) => key === data.step);
  return ['run', 'Step ' + (index + 1) + ' of 6 · ' + STEP_LABEL[data.step]];
}

function donut(parts) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  if (!total) return '<p class="empty">No tests have run yet. The chart appears after the first run.</p>';
  const cx = 110, cy = 110, outer = 98, inner = 62;
  const at = (radius, angle) => (cx + radius * Math.cos(angle)).toFixed(2) + ' ' + (cy + radius * Math.sin(angle)).toFixed(2);
  let angle = -Math.PI / 2;
  const slices = parts.filter(part => part.value > 0).map((part, i) => {
    const sweep = Math.min(part.value / total * Math.PI * 2, Math.PI * 2 - 0.0001);
    const end = angle + sweep, big = sweep > Math.PI ? 1 : 0;
    const d = `M${at(outer, angle)} A${outer} ${outer} 0 ${big} 1 ${at(outer, end)} L${at(inner, end)} A${inner} ${inner} 0 ${big} 0 ${at(inner, angle)} Z`;
    angle = end;
    return `<path class="slice s${i + 1}" style="animation-delay:${i * 90}ms" d="${d}"><title>${esc(part.label)}: ${num(part.value)}</title></path>`;
  }).join('');
  const legend = parts.map((part, i) => `<li><i class="s${i + 1}"></i><span>${esc(part.label)}</span><b>${num(part.value)}</b><span class="dim">${Math.round(part.value / total * 100)}%</span></li>`).join('');
  return `<div class="donut"><svg viewBox="0 0 220 220" role="img" aria-label="Tests by type. ${parts.map(p => esc(p.label) + ' ' + num(p.value)).join(', ')}">${slices}<text class="hero" x="110" y="114" text-anchor="middle">${num(total)}</text><text class="herosub" x="110" y="136" text-anchor="middle">tests</text></svg><ul class="legend">${legend}</ul></div>`;
}

function bars(rows, format = duration, emptyText = 'No time recorded yet.') {
  const max = Math.max(...rows.map(row => row.value), 0);
  if (!max) return '<p class="empty">' + emptyText + '</p>';
  return '<div class="bars">' + rows.map((row, i) => `<div class="bar-row"><span>${esc(row.label)}</span><div class="bar-track"><i style="width:${Math.max(1, row.value / max * 100).toFixed(1)}%;animation-delay:${i * 60}ms"></i></div><b>${row.value ? format(row.value) : '0'}</b></div>`).join('') + '</div>';
}

const STYLE = `
:root{--bg:#ffffff;--surface:#f3f6fb;--surface-2:#e9eef7;--fg:#0a0e17;--muted:#4b5672;--line:#d6deec;--accent:#1650f0;--accent-ink:#ffffff;--accent-soft:#e3ebff;--ok:#0f8a57;--warn:#a86a12;--danger:#cf2f47;--viz-1:#0f4a96;--viz-2:#2370cd;--viz-3:#519ced;--motion-fast:150ms;--motion-base:200ms;--motion-chart:500ms;--ease-out:cubic-bezier(.2,.7,.2,1);color-scheme:light}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#05070c;--surface:#0c111b;--surface-2:#121a29;--fg:#eef2fa;--muted:#98a4bd;--line:#1e293c;--accent:#4a86ff;--accent-ink:#04070d;--accent-soft:#0e1e3e;--ok:#38cc8a;--warn:#eeb04a;--danger:#ff5d73;--viz-1:#9dc8f7;--viz-2:#519ced;--viz-3:#2370cd;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#05070c;--surface:#0c111b;--surface-2:#121a29;--fg:#eef2fa;--muted:#98a4bd;--line:#1e293c;--accent:#4a86ff;--accent-ink:#04070d;--accent-soft:#0e1e3e;--ok:#38cc8a;--warn:#eeb04a;--danger:#ff5d73;--viz-1:#9dc8f7;--viz-2:#519ced;--viz-3:#2370cd;color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.wrap{max-width:1180px;margin:0 auto;padding:28px max(16px,env(safe-area-inset-right,0px)) 48px max(16px,env(safe-area-inset-left,0px));display:grid;gap:18px}
.wrap>*{min-width:0;animation:rise var(--motion-chart) var(--ease-out) backwards}
.wrap>*:nth-child(2){animation-delay:60ms}.wrap>*:nth-child(3){animation-delay:120ms}.wrap>*:nth-child(4){animation-delay:180ms}.wrap>*:nth-child(n+5){animation-delay:240ms}
@keyframes rise{from{opacity:0;transform:translateY(12px)}}
h1,h2{margin:0;letter-spacing:-.01em;line-height:1.2}
h1{font-size:1.7rem;font-weight:650}
h2{font-size:1rem;font-weight:600}
.mono{font-family:ui-monospace,"Cascadia Code",Consolas,monospace;font-size:.82rem}
.dim{color:var(--muted)}
header.top{display:flex;justify-content:space-between;align-items:start;gap:14px;flex-wrap:wrap}
header.top>div:first-child{display:grid;gap:6px;min-width:0}
.tag{font:500 .7rem ui-monospace,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.side{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.pill{display:inline-flex;align-items:center;gap:8px;font:500 .8rem ui-monospace,Consolas,monospace;padding:6px 11px;border-radius:999px;border:1px solid var(--line);background:var(--surface)}
.pill i{width:8px;height:8px;border-radius:50%;background:var(--muted);flex:none}
.pill.good i,.pill.pass i{background:var(--ok)}.pill.bad i,.pill.fail i{background:var(--danger)}.pill.wait i,.pill.skipped i{background:var(--warn)}
.pill.run i,.pill.running i{background:var(--accent);animation:blink 1s ease-in-out infinite}
@keyframes blink{50%{opacity:.3}}
button.theme{font:500 .8rem system-ui,sans-serif;border:1px solid var(--line);background:var(--surface);color:var(--fg);padding:6px 11px;border-radius:7px;cursor:pointer;transition:border-color var(--motion-fast) var(--ease-out),transform var(--motion-fast) var(--ease-out)}
button.theme:hover{border-color:var(--accent)}button.theme:active{transform:scale(.97)}button.theme:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.steps{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:4px}
.steps span{font:500 .74rem ui-monospace,Consolas,monospace;padding:8px;border-radius:5px;text-align:center;background:var(--surface);color:var(--muted);border:1px solid var(--line);transition:background var(--motion-base) var(--ease-out)}
.steps span.done{background:var(--accent-soft);color:var(--accent);border-color:transparent}
.steps span.now{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tile{border:1px solid var(--line);border-radius:10px;padding:12px 14px;display:grid;gap:2px;align-content:start;transition:border-color var(--motion-fast) var(--ease-out)}
.tile:hover{border-color:var(--accent)}
.tile small{font-size:.78rem;color:var(--muted)}
.tile b{font-size:1.45rem;font-weight:650;font-variant-numeric:tabular-nums}
.tile span{font:500 .76rem ui-monospace,Consolas,monospace;color:var(--muted)}
.grid2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.card{border:1px solid var(--line);border-radius:10px;padding:14px;display:grid;gap:10px;align-content:start;min-width:0}
.gates{display:flex;gap:8px;flex-wrap:wrap}
.donut{display:grid;grid-template-columns:minmax(0,150px) minmax(0,1fr);gap:14px;align-items:center}
.donut svg{display:block;width:100%;height:auto}
.slice{stroke:var(--bg);stroke-width:2;animation:fade var(--motion-chart) ease backwards;transition:opacity var(--motion-fast)}
.donut svg:hover .slice{opacity:.4}.donut svg .slice:hover{opacity:1}
@keyframes fade{from{opacity:0}}
.s1{fill:var(--viz-1);background:var(--viz-1)}.s2{fill:var(--viz-2);background:var(--viz-2)}.s3{fill:var(--viz-3);background:var(--viz-3)}
.hero{font:650 30px system-ui,sans-serif;fill:var(--fg)}.herosub{font:400 14px ui-monospace,Consolas,monospace;fill:var(--muted)}
.legend{list-style:none;margin:0;padding:0;display:grid;gap:6px;font-size:.86rem}
.legend li{display:grid;grid-template-columns:12px minmax(0,1fr) auto auto;gap:8px;align-items:center}
.legend i{width:12px;height:12px;border-radius:3px}
.legend b,.bar-row b{font-variant-numeric:tabular-nums}
.bars{display:grid;gap:8px}
.bar-row{display:grid;grid-template-columns:96px minmax(0,1fr) 78px;gap:10px;align-items:center;font-size:.84rem}
.bar-row b{text-align:right;font-weight:600}
.bar-track{height:14px;border-radius:0 4px 4px 0;background:var(--surface)}
.bar-track i{display:block;height:100%;border-radius:0 4px 4px 0;background:var(--accent);transform-origin:left;animation:grow var(--motion-chart) var(--ease-out) backwards}
@keyframes grow{from{transform:scaleX(0)}}
.tbl{overflow-x:auto;border:1px solid var(--line);border-radius:10px}
table{border-collapse:collapse;width:100%;min-width:620px;font-size:.86rem}
th,td{text-align:left;padding:9px 13px;border-bottom:1px solid var(--line);vertical-align:top}
th{font:500 .7rem ui-monospace,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);background:var(--surface)}
tr:last-child td{border-bottom:0}
tbody tr{transition:background var(--motion-fast) var(--ease-out)}tbody tr:hover{background:var(--surface)}
td.t,td.h{font-family:ui-monospace,Consolas,monospace;font-size:.8rem;white-space:nowrap}
td.bad{color:var(--danger)}td.good{color:var(--ok)}td.you{font-weight:600}
.sev{font:600 .7rem ui-monospace,Consolas,monospace;padding:2px 7px;border-radius:999px;border:1px solid var(--line)}
.sev.CRITICAL,.sev.HIGH{border-color:var(--danger);color:var(--danger)}.sev.MEDIUM{border-color:var(--warn);color:var(--warn)}
.empty{color:var(--muted);font-size:.86rem;margin:0}
a{color:var(--accent)}
footer{color:var(--muted);font-size:.8rem}
@media (max-width:860px){.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}.grid2{grid-template-columns:minmax(0,1fr)}}
@media (max-width:560px){.steps{grid-template-columns:repeat(3,minmax(0,1fr))}.donut{grid-template-columns:minmax(0,1fr)}.bar-row{grid-template-columns:78px minmax(0,1fr) 64px}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;

const THEME_SCRIPT = `(function(){var r=document.documentElement,k='team-tracker-theme';try{var t=localStorage.getItem(k);if(t==='dark'||t==='light')r.setAttribute('data-theme',t)}catch(e){}var b=document.getElementById('theme');if(b)b.addEventListener('click',function(){var d=r.getAttribute('data-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var n=d==='dark'?'light':'dark';r.setAttribute('data-theme',n);try{localStorage.setItem(k,n)}catch(e){}})})();`;

function page(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<style>${STYLE}</style>
</head>
<body>
<main class="wrap">
${body}
</main>
<script>${THEME_SCRIPT}</script>
</body>
</html>
`;
}

function statusLabel(f) {
  if (f.status === 'fixed') return 'Fixed' + (f.commit ? ' in ' + esc(f.commit) : '');
  if (f.status === 'accepted') return 'Accepted' + (f.note ? '. ' + esc(f.note) : '');
  if (f.status === 'dismissed') return 'Dismissed' + (f.note ? '. ' + esc(f.note) : '');
  return 'Open';
}

function renderFeature(data) {
  const [statusKind, status] = statusText(data);
  const stepIndex = data.step === 'done' ? STEPS.length : STEPS.findIndex(([key]) => key === (data.step === 'fix' ? 'verify' : data.step === 'stopped' ? 'verify' : data.step));
  const steps = STEPS.map(([, label], i) => `<span class="${i < stepIndex ? 'done' : i === stepIndex ? 'now' : ''}">${esc(label)}</span>`).join('');
  let added = 0, removed = 0, fileCount = 0;
  for (const commit of data.commits) { added += commit.added; removed += commit.removed; fileCount += commit.files; }
  const testsTotal = data.tests.unit + data.tests.browser + data.tests.security;
  const open = data.findings.filter(f => f.status === 'open').length;
  const fixedCount = data.findings.filter(f => f.status === 'fixed').length;
  const closedOther = data.findings.length - open - fixedCount;
  const seconds = stepSeconds(data);
  const timeRows = [...STEPS.map(([key, label]) => ({ label, value: seconds[key] || 0 })), { label: 'Fix loop', value: seconds.fix || 0 }];
  const last = data.commits[data.commits.length - 1];
  const tk = tokenTotals(data);
  const tokenRows = Object.entries(tk.byStep).map(([label, value]) => ({ label, value }));
  const tokenCard = `<section class="card"><h2>Tokens used</h2><p class="mono dim">${num(tk.total)} tokens${tk.budget ? ' of a budget of ' + num(tk.budget) + ' (' + Math.round(tk.total / tk.budget * 100) + '%)' : ', no budget set'}</p>${bars(tokenRows, num, 'No tokens recorded yet.')}</section>`;

  const gates = GATES.filter(([key]) => data.hasScreens || key !== 'design').map(([key, label]) => `<span class="pill ${esc(data.gates[key] || 'idle')}"><i></i>${esc(label)}${data.gates[key] === 'skipped' ? ' skipped' : ''}</span>`).join('');

  const findings = data.findings.length ? `<div class="tbl"><table><thead><tr><th>Id</th><th>Gate</th><th>Severity</th><th>Where</th><th>Problem</th><th>Owner</th><th>Status</th></tr></thead><tbody>${data.findings.map(f => `<tr><td class="h">${esc(f.id)}</td><td>${esc(f.gate)}</td><td><span class="sev ${esc(f.severity)}">${esc(f.severity)}</span></td><td class="h">${esc(f.where)}</td><td>${esc(f.text)}</td><td>${esc(f.owner)}</td><td class="${f.status === 'open' ? 'bad' : 'good'}">${statusLabel(f)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No findings so far.</p>';

  const log = `<div class="tbl"><table><thead><tr><th>Time</th><th>Agent</th><th>What happened</th><th>Commit</th></tr></thead><tbody>${data.events.map(e => `<tr><td class="t">${esc(when(e.at))}</td><td>${esc(e.agent)}</td><td class="${esc(e.kind)}">${esc(e.text)}</td><td class="h">${e.commit ? esc(e.commit) : '—'}</td></tr>`).join('')}</tbody></table></div>`;

  const commitTable = data.commits.length ? `<div class="tbl"><table><thead><tr><th>Commit</th><th>Message</th><th>Files</th><th>Lines</th><th>When</th></tr></thead><tbody>${data.commits.map(c => `<tr><td class="h">${esc(c.hash)}</td><td>${esc(c.message)}</td><td>${num(c.files)}</td><td class="h">+${num(c.added)} −${num(c.removed)}</td><td class="t">${esc(when(c.at))}</td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No commits yet. They appear here after the first one.</p>';

  const body = `
<header class="top">
  <div>
    <span class="tag">Feature tracker</span>
    <h1>${esc(data.title)}</h1>
    <span class="mono dim">${esc(data.branch)}${last ? ' · updated at commit ' + esc(last.hash) : ''} · ${esc(when(data.updatedAt))}</span>
  </div>
  <div class="side"><span class="pill ${statusKind}"><i></i>${esc(status)}</span><button class="theme" id="theme" type="button">Theme</button></div>
</header>
<div class="steps" aria-label="Progress through the six steps">${steps}</div>
<section class="tiles">
  <div class="tile"><small>Commits</small><b>${num(data.commits.length)}</b><span>${num(fileCount)} file changes · +${num(added)} −${num(removed)} lines</span></div>
  <div class="tile"><small>Plan</small><b>${num(data.tasks.done)} / ${num(data.tasks.total)}</b><span>tasks done · ${num(data.criteria.proven)} of ${num(data.criteria.total)} criteria proven</span></div>
  <div class="tile"><small>Tests</small><b>${num(testsTotal)}</b><span>${num(data.tests.failed)} failing in the last run</span></div>
  <div class="tile"><small>Findings</small><b>${num(fixedCount)} / ${num(open)}</b><span>fixed / open · ${num(closedOther)} accepted or dismissed · fix round ${num(data.fixRound)}</span></div>
</section>
<section class="card"><h2>Gates</h2><div class="gates">${gates}</div></section>
<section class="grid2">
  <div class="card"><h2>Tests by type</h2>${donut([{ label: 'Unit', value: data.tests.unit }, { label: 'Browser', value: data.tests.browser }, { label: 'Security', value: data.tests.security }])}</div>
  <div class="card"><h2>Time in each step</h2>${bars(timeRows)}</div>
</section>
${tokenCard}
<section class="card"><h2>Findings</h2>${findings}</section>
<section class="card"><h2>Work log</h2>${log}</section>
<section class="card"><h2>Commits</h2>${commitTable}</section>
<footer>${data.prUrl ? 'Pull request: <a href="' + esc(data.prUrl) + '">' + esc(data.prUrl) + '</a> · ' : ''}${data.designLink ? 'Design: <a href="' + esc(data.designLink) + '">' + esc(data.designLink) + '</a> · ' : ''}Reports are in the reports folder beside this file.</footer>`;
  return page(data.title + ' tracker', body);
}

function index(dir, worktrees) {
  mkdirSync(dir, { recursive: true });
  const bases = [dir];
  if (worktrees && existsSync(worktrees)) {
    for (const entry of readdirSync(worktrees, { withFileTypes: true })) {
      if (entry.isDirectory()) bases.push(join(worktrees, entry.name, 'trackers'));
    }
  }
  // A feature in progress keeps its tracker in its worktree. The newest copy of each feature wins.
  const newest = new Map();
  for (const base of bases) {
    if (!existsSync(base)) continue;
    for (const entry of readdirSync(base, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const file = join(base, entry.name, 'data.json');
      if (!existsSync(file)) continue;
      const data = JSON.parse(readFileSync(file, 'utf8'));
      data.href = relative(dir, join(base, entry.name, 'index.html')).split(sep).join('/');
      const seen = newest.get(data.feature);
      if (!seen || seen.updatedAt < data.updatedAt) newest.set(data.feature, data);
    }
  }
  const rows = [...newest.values()];
  rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const active = rows.filter(r => r.step !== 'done').length;
  const table = rows.length ? `<div class="tbl"><table><thead><tr><th>Feature</th><th>Status</th><th>Tests</th><th>Findings open</th><th>Commits</th><th>Updated</th></tr></thead><tbody>${rows.map(data => { const [kind, status] = statusText(data); return `<tr><td><a href="${esc(data.href)}">${esc(data.title)}</a><br><span class="mono dim">${esc(data.branch)}</span></td><td><span class="pill ${kind}"><i></i>${esc(status)}</span></td><td>${num(data.tests.unit + data.tests.browser + data.tests.security)}</td><td>${num(data.findings.filter(f => f.status === 'open').length)}</td><td>${num(data.commits.length)}</td><td class="t">${esc(when(data.updatedAt))}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="empty">No features yet. The first one appears here when it starts.</p>';
  const body = `
<header class="top">
  <div><span class="tag">Feature trackers</span><h1>All features</h1><span class="mono dim">${num(rows.length)} features · ${num(active)} in progress</span></div>
  <div class="side"><button class="theme" id="theme" type="button">Theme</button></div>
</header>
<section class="tiles">
  <div class="tile"><small>Features</small><b>${num(rows.length)}</b><span>in this repository</span></div>
  <div class="tile"><small>In progress</small><b>${num(active)}</b><span>not yet merged</span></div>
  <div class="tile"><small>Waiting for you</small><b>${num(rows.filter(r => /^your/.test(r.waitingFor) || r.step === 'stopped').length)}</b><span>plan approval, merge or a decision</span></div>
  <div class="tile"><small>Open findings</small><b>${num(rows.reduce((sum, r) => sum + r.findings.filter(f => f.status === 'open').length, 0))}</b><span>across all features</span></div>
</section>
${table}`;
  writeFileSync(join(dir, 'index.html'), page('Feature trackers', body), 'utf8');
  console.log('index written: ' + join(dir, 'index.html'));
}

// ---------- main ----------
const { flags, pairs, rest } = parseArgs(process.argv.slice(2));
const [command, target] = rest;
if (!command || !target) fail('usage: node tracker.mjs <init|set|event|finding|fixed|resolve|tokens|commits|rehash|build|index> <dir> [options]');
const dir = resolve(target);
switch (command) {
  case 'init': init(dir, flags); break;
  case 'set': set(dir, pairs); break;
  case 'event': event(dir, flags); break;
  case 'finding': finding(dir, flags); break;
  case 'fixed': fixed(dir, flags); break;
  case 'resolve': resolveFinding(dir, flags); break;
  case 'tokens': tokens(dir, flags); break;
  case 'commits': commits(dir); break;
  case 'rehash': rehash(dir, flags); break;
  case 'build': save(dir, load(dir)); break;
  case 'index': index(dir, typeof flags.worktrees === 'string' ? resolve(flags.worktrees) : ''); break;
  default: fail('unknown command ' + command);
}
