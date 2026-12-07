#!/usr/bin/env node
// Route check for team-skill. Reads the real diff and says which checks the orchestrator may not
// leave out. It only sets a floor: the orchestrator may always run more. It fails closed, so a file
// it cannot classify counts as code that needs security and QA. No dependencies. Node 18 or newer.
//
//   node routecheck.mjs <repo> --base <ref>
//
// Reads the diff from the merge base of <ref> and HEAD to the working tree, plus untracked files.
// trackers/ and .claude/team-skill/ are left out. Risky paths come from built-in names and
// riskyPaths in .claude/team-skill/config.yml.
//
// Exit code 0 the floor is printed, 3 a risky area changed (run the full loop), 2 bad use.

import { readFileSync, existsSync } from 'node:fs';
import { join, extname, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const RISKY_WORDS = new Set((
  'auth authentication authorization login logout signin signup register password passwords session sessions oauth otp token tokens ' +
  'payment payments pay billing checkout money wallet invoice invoices pricing price prices subscription subscriptions order orders ' +
  'security permission permissions middleware critical secret secrets env webhook webhooks migration migrations schema').split(' '));
const SERVER_WORDS = new Set('api server servers route routes controller controllers db database models actions functions services workers jobs lambda'.split(' '));
const DOCS = new Set(['.md', '.mdx', '.txt', '.rst']);
const LOOKS = new Set(['.css', '.scss', '.less', '.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.ico', '.woff', '.woff2']);
const UI = new Set(['.css', '.scss', '.less', '.html', '.vue', '.svelte', '.jsx', '.tsx']);
const MANIFEST = /(^|\/)(package(-lock)?\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|composer\.(json|lock)|Gemfile(\.lock)?|requirements[^/]*\.txt|Pipfile(\.lock)?|poetry\.lock|pyproject\.toml|go\.(mod|sum)|Cargo\.(toml|lock)|pom\.xml|build\.gradle(\.kts)?|pubspec\.(yaml|lock))$/i;
const INFRA = /(^|\/)(\.github\/|Dockerfile|docker-compose|\.env|nginx|vercel\.json|netlify\.toml)|\.(sql|ya?ml|toml|sh|ps1|tf)$/i;
const TEST = /(^|\/)(tests?|__tests__|e2e)\/|\.(test|spec|sec)\.[a-z]+$/i;
// Added lines that take input, send data, run code or touch a secret.
const SENSITIVE = /innerHTML|outerHTML|dangerouslySetInnerHTML|v-html|\{@html|\beval\s*\(|new Function|child_process|\bexec(Sync|File)?\s*\(|\bfetch\s*\(|axios|XMLHttpRequest|WebSocket|postMessage|\breq\.(body|query|params|headers|cookies)|process\.env|import\.meta\.env|document\.cookie|localStorage|sessionStorage|type=["'](file|password)["']|<form\b|<script\b|<iframe\b|target=["']_blank|window\.(location|open)|\bredirect\s*\(|\b(SELECT|INSERT|UPDATE|DELETE)\b[^\n]*\b(FROM|INTO|SET)\b|api[_-]?key|secret|authorization/i;
const REVIEWER_LINES = 150;
const DESIGN_LINES = 60;

function fail(message) {
  console.error(message);
  process.exit(2);
}

const args = process.argv.slice(2);
const at = args.indexOf('--base');
if (at < 0 || !args[at + 1] || args[0].startsWith('--')) fail('Usage: node routecheck.mjs <repo> --base <ref>');
const repo = resolve(args[0]);
const base = args[at + 1];
if (base.startsWith('-')) fail('The base must be a branch or a commit.');

const git = (...a) => execFileSync('git', ['-C', repo, '-c', 'core.quotePath=false', ...a], { encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'pipe'] });

let from, changed, untracked;
try {
  from = git('merge-base', base, 'HEAD').trim();
  changed = git('diff', '--numstat', '--no-renames', '-z', from).split('\0').filter(Boolean);
  untracked = git('ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean);
} catch (error) {
  fail('git failed: ' + String(error.stderr || error.message).trim());
}

let extraRisky = [];
const config = join(repo, '.claude/team-skill/config.yml');
if (existsSync(config)) {
  const line = readFileSync(config, 'utf8').match(/^riskyPaths:\s*\[(.*)\]/m);
  if (line) extraRisky = line[1].split(',').map(s => s.trim().replace(/^["']|["']$/g, '').toLowerCase()).filter(Boolean);
}

const skip = path => /^(trackers|\.claude\/team-skill)\//.test(path);
const files = [];
for (const entry of changed) {
  const [added, removed, ...rest] = entry.split('\t');
  const path = rest.join('\t');
  if (skip(path)) continue;
  const lines = added === '-' ? 0 : Number(added) + Number(removed);
  const patch = added === '-' ? '' : git('diff', '-U0', '--no-renames', from, '--', path);
  files.push({ path, lines, added: patch.split('\n').filter(l => l.startsWith('+') && !l.startsWith('+++ ')).join('\n'), isNew: patch.includes('\nnew file mode ') });
}
for (const path of untracked) {
  if (skip(path)) continue;
  let text = '';
  try { text = readFileSync(join(repo, path), 'utf8'); } catch { /* unreadable counts as empty, the path rules still apply */ }
  files.push({ path, lines: text.split('\n').length, added: text, isNew: true });
}

const need = new Map();
const require_ = (check, why) => { if (!need.has(check)) need.set(check, why); };
let risky = '';
let codeLines = 0;
let uiLines = 0;

for (const file of files) {
  const lower = file.path.toLowerCase();
  const ext = extname(lower);
  const words = file.path.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
  if (DOCS.has(ext) && !MANIFEST.test(file.path)) continue;
  const test = TEST.test(file.path);
  if (!test && (words.some(w => RISKY_WORDS.has(w)) || extraRisky.some(p => lower.includes(p)))) risky ||= file.path;
  if (UI.has(ext) && !test) {
    uiLines += file.lines;
    if (file.isNew && ext !== '.css' && ext !== '.scss' && ext !== '.less') require_('design', 'new UI file ' + file.path);
  }
  if (test) continue;
  if (MANIFEST.test(file.path)) { require_('security', 'dependency file ' + file.path); require_('qa', 'dependency file ' + file.path); continue; }
  if (LOOKS.has(ext)) {
    if (/url\(\s*["']?(https?:)?\/\/|@import/i.test(file.added)) require_('security', 'outside resource in ' + file.path);
    continue;
  }
  codeLines += file.lines;
  require_('qa', 'code changed in ' + file.path);
  const plainUi = UI.has(ext) || ['.js', '.ts', '.mjs'].includes(ext);
  if (!plainUi) require_('security', 'not a UI file: ' + file.path);
  else if (words.some(w => SERVER_WORDS.has(w))) require_('security', 'server side path ' + file.path);
  else if (SENSITIVE.test(file.added)) require_('security', 'input, network, storage or code execution in ' + file.path);
  if (INFRA.test(file.path)) require_('security', 'build or infrastructure file ' + file.path);
}

if (uiLines >= DESIGN_LINES) require_('design', uiLines + ' changed UI lines');
if (codeLines >= REVIEWER_LINES) require_('review', codeLines + ' changed code lines');
if (risky) for (const check of ['review', 'security', 'qa']) require_(check, 'risky path ' + risky);

console.log(`Files ${files.length}, code lines ${codeLines}, UI lines ${uiLines}`);
console.log('Always: cheap checks (build, types, lint, unit, text, slop) and an independent Tech Lead audit');
for (const check of ['review', 'security', 'qa', 'design']) {
  console.log(`${check}: ${need.has(check) ? 'REQUIRED, ' + need.get(check) : 'optional, your call'}`);
}
if (risky) {
  console.log('RISKY: ' + risky + '. Run the full loop and ask the user to approve the plan.');
  process.exit(3);
}
