#!/usr/bin/env node
// Preflight overlap check for team-skill. Run before any agent is dispatched.
// Lists features in progress and the files each one changed, and compares them with the files a new request will touch.
// No dependencies. Node 18 or newer.
//
//   node overlap.mjs <repoDir> [--files a.ts,b/c.ts] [--base development]
//
// In progress means the tracker step is not done and not stopped. Trackers are read from
// <repoDir>/trackers and <repoDir>/.worktrees/*/trackers. Remote feature refs (refs/remotes/*/feature/*) and
// local feature/* branches with unmerged commits and no tracker are listed too. A ref is stale when it has no
// commits ahead of <base> or its last commit is over 30 days old. Stale refs are listed and never cause exit 3. Changed files come from
// git diff --name-only <base>...<branch>. A --files entry ending in / matches everything under it.
// Exit code 0: no overlap, or no --files given. Exit code 3: overlap found. Exit code 1: error.

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const flags = {};
const rest = [];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) { flags[args[i].slice(2)] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; }
  else rest.push(args[i]);
}
if (!rest[0]) { console.error('overlap: usage: node overlap.mjs <repoDir> [--files a,b] [--base development]'); process.exit(1); }
const repo = resolve(rest[0]);
const base = typeof flags.base === 'string' ? flags.base : 'development';
const wanted = typeof flags.files === 'string' ? flags.files.split(',').map(s => s.trim().split(String.fromCharCode(92)).join('/')).filter(Boolean) : null;

function git(...a) { return execFileSync('git', ['-C', repo, ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); }
function subdirs(p) { return existsSync(p) ? readdirSync(p, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => join(p, d.name)) : []; }

const roots = [join(repo, 'trackers'), ...subdirs(join(repo, '.worktrees')).map(w => join(w, 'trackers'))];
const seen = new Set();
const active = [];
for (const root of roots) {
  for (const dir of subdirs(root)) {
    const file = join(dir, 'data.json');
    if (!existsSync(file)) continue;
    let data;
    try { data = JSON.parse(readFileSync(file, 'utf8')); } catch { continue; }
    if (['done', 'stopped'].includes(data.step) || !data.branch || seen.has(data.branch)) continue;
    seen.add(data.branch);
    active.push({ title: data.title || data.branch, branch: data.branch, step: data.step });
  }
}

let overlap = false;
// Branches with no tracker: remote feature refs, and local feature branches with unmerged commits.
function lines(...a) { try { return git(...a).split(String.fromCharCode(10)).map(s => s.trim()).filter(Boolean); } catch { return []; } }
const known = new Set(active.map(f => f.branch));
const extra = [];
for (const ref of lines('for-each-ref', '--format=%(refname:short)', 'refs/remotes/*/feature/*')) {
  const name = ref.replace(/^[^/]+\//, '');
  if (!known.has(name)) { extra.push({ title: '(no tracker)', branch: ref, step: 'remote ref', name }); known.add(name); }
}
for (const ref of lines('for-each-ref', '--format=%(refname:short)', 'refs/heads/feature/*')) {
  if (known.has(ref)) continue;
  if (Number(lines('rev-list', '--count', base + '..' + ref)[0] || 0) > 0) { extra.push({ title: '(no tracker)', branch: ref, step: 'local, unmerged', name: ref }); known.add(ref); }
}
function staleReason(ref) {
  if (Number(lines('rev-list', '--count', base + '..' + ref)[0] || 0) === 0) return 'merged or empty';
  const at = Number(lines('log', '-1', '--format=%ct', ref)[0] || 0);
  return at && Date.now() / 1000 - at > 30 * 86400 ? 'last commit over 30 days ago' : '';
}
for (const e of extra) active.push({ ...e, stale: staleReason(e.branch) });
for (const f of active.filter(x => !x.stale && x.step.startsWith('remote'))) f.note = '';
if (!active.length) console.log('No features in progress.');
for (const f of active) {
  let files = [];
  try { files = git('diff', '--name-only', base + '...' + f.branch).split('\n').map(s => s.trim()).filter(Boolean); }
  catch { try { files = git('diff', '--name-only', base + '...refs/heads/' + f.branch).split('\n').filter(Boolean); } catch { console.log('(could not diff ' + f.branch + ')'); } }
  const hits = wanted ? files.filter(p => wanted.some(w => p === w || (w.endsWith('/') && p.startsWith(w)))) : [];
  if (hits.length && !f.stale) overlap = true;
  console.log(`${f.branch} [${f.step}] ${f.title}: ${files.length} changed file(s)` + (f.stale ? `, STALE (${f.stale}), not counted` : '') + (hits.length ? `, OVERLAP ${hits.length}: ${hits.join(' ')}` : ''));
  if (!wanted) for (const p of files) console.log('  ' + p);
}
if (wanted) console.log(overlap ? 'OVERLAP found' : 'No overlap');
process.exit(overlap ? 3 : 0);
