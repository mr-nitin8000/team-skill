#!/usr/bin/env node
// Slop check for team-skill. A static check of UI source for the signs in rules/slop-signs.md
// that can be read from the code. It does not render anything, so it never replaces looking at the screen.
// No dependencies. Node 18 or newer.
//
//   node slopcheck.mjs [--config <path>] [--allow <rule,rule>] <file or folder> [more]
//   node slopcheck.mjs --changed <base> [paths]   only UI files changed since <base>, trackers/ left out.
//                                                 Findings on changed lines fail. Older lines are warnings.
//
// Reads .html .css .jsx .tsx .vue .svelte files.
// Rules: gradient, gradient-text, glow, emoji, uppercase-tracking, heavy-weight, transition-all,
// infinite-animation, spacing.
//
// Overrides, for a project's real brand or a design link the user gave:
//   in the file     slop-allow <rule>: <reason>        this line and the next one
//                   slop-allow-file <rule>: <reason>   the whole file
//                   inside any comment of the file's language. A reason is required.
//   in the config   slopAllow: [gradient]              the rule is off for the project
//                   slopIgnorePaths: [vendor, emails]  folders or path parts that are skipped
//   on one run      --allow gradient,heavy-weight
//
// Values set by a spacing token (a custom property whose name has space, gap, pad, margin or gutter)
// are allowed. The config is found the same way textcheck.mjs finds it.
//
// Exit code 0 when there is no finding (warnings may still be listed), 1 on findings, 2 on bad use.

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, extname, dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const EXTENSIONS = new Set(['.html', '.css', '.jsx', '.tsx', '.vue', '.svelte']);
const SKIP_DIRS = new Set(['node_modules', '.git', '.worktrees', '.next', 'dist', 'build', 'coverage', 'playwright-report', 'test-results']);
const RULES = {
  gradient: 'use one solid surface from the neutral ramp, accent only where it means something',
  'gradient-text': 'use the solid primary text color',
  glow: 'remove the colored shadow, show depth with surface steps and hairlines',
  emoji: 'use a line icon from the project icon set, or nothing',
  'uppercase-tracking': 'write the label in sentence case with normal letter spacing',
  'heavy-weight': 'use 400 or 500, 600 at most, and size or color for hierarchy',
  'transition-all': 'name the properties, such as color, background-color, opacity and transform',
  'infinite-animation': 'stop the loop, unless it shows loading or live data',
  spacing: 'move to the 4px grid or use a spacing token',
};
const LOADING = /spin|load|skeleton|shimmer|progress|busy|pending|\blive\b/i;

function findConfig(explicit) {
  if (explicit) {
    if (!existsSync(explicit)) { console.error('slopcheck: config not found: ' + explicit); process.exit(2); }
    return resolve(explicit);
  }
  const local = join(process.cwd(), '.claude', 'team-skill', 'config.yml');
  if (existsSync(local)) return local;
  try {
    const common = execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    const main = join(dirname(common), '.claude', 'team-skill', 'config.yml');
    if (existsSync(main)) return main;
  } catch { /* not a git repository */ }
  return join(dirname(fileURLToPath(import.meta.url)), '..', 'config.yml');
}

function listSetting(text, key) {
  const match = text.match(new RegExp('^\\s*' + key + ':\\s*\\[(.*)\\]\\s*(#.*)?$', 'm'));
  if (!match) return [];
  return match[1].split(',').map(item => item.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
}

// ---- colors ----

const NAMED = { red: '#ff0000', blue: '#0000ff', green: '#008000', purple: '#800080', violet: '#ee82ee', pink: '#ffc0cb', orange: '#ffa500', yellow: '#ffff00', cyan: '#00ffff', magenta: '#ff00ff', fuchsia: '#ff00ff', indigo: '#4b0082', teal: '#008080', lime: '#00ff00', crimson: '#dc143c', gold: '#ffd700', hotpink: '#ff69b4', deeppink: '#ff1493', skyblue: '#87ceeb', royalblue: '#4169e1' };
const COLOR = /#[0-9a-f]{3,8}\b|(?:rgb|hsl)a?\([^()]*\)|ok(?:lch|lab)\([^()]*\)|\b(?:transparent|currentcolor|white|black|red|blue|green|purple|violet|pink|orange|yellow|cyan|magenta|fuchsia|indigo|teal|lime|crimson|gold|hotpink|deeppink|skyblue|royalblue)\b/gi;

function rgbInfo(r, g, b, a) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let hue = 0;
  if (d) {
    if (max === r) hue = ((g - b) / d + 6) % 6;
    else if (max === g) hue = (b - r) / d + 2;
    else hue = (r - g) / d + 4;
    hue *= 60;
  }
  return { hue, chromatic: d / 255 > 0.2, alpha: a };
}

const part = (text, scale) => (text.endsWith('%') ? parseFloat(text) / 100 * scale : parseFloat(text));

function colorInfo(token) {
  let t = token.trim().toLowerCase();
  if (t === 'transparent') return { chromatic: false, alpha: 0 };
  if (NAMED[t]) t = NAMED[t];
  if (t.startsWith('#')) {
    let hex = t.slice(1);
    if (hex.length < 6) hex = [...hex].map(c => c + c).join('');
    const n = i => parseInt(hex.slice(i, i + 2), 16);
    return rgbInfo(n(0), n(2), n(4), hex.length === 8 ? n(6) / 255 : 1);
  }
  const args = (t.match(/\(([^)]*)\)/)?.[1] || '').split(/[\s,/]+/).filter(Boolean);
  if (args.length < 3) return { chromatic: false, alpha: 1 };
  const alpha = args[3] === undefined ? 1 : part(args[3], 1);
  if (t.startsWith('rgb')) return rgbInfo(part(args[0], 255), part(args[1], 255), part(args[2], 255), alpha);
  if (t.startsWith('hsl')) {
    const h = parseFloat(args[0]), s = parseFloat(args[1]) / 100, l = parseFloat(args[2]) / 100;
    return { hue: ((h % 360) + 360) % 360, chromatic: s * (1 - Math.abs(2 * l - 1)) > 0.2, alpha };
  }
  if (t.startsWith('oklch')) return { hue: parseFloat(args[2]) || 0, chromatic: part(args[1], 0.4) > 0.07, alpha };
  return { chromatic: false, alpha };
}

// Replaces var(--x, fallback) with the first definition found in the checked files.
function expand(value, tokens, depth = 0) {
  if (depth > 5 || !value.includes('var(')) return value;
  const next = value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*((?:[^()]|\([^()]*\))*))?\)/g, (m, name, fallback) => tokens.get(name) ?? fallback ?? m);
  return next === value ? value : expand(next, tokens, depth + 1);
}

const colorsIn = value => (value.match(COLOR) || []).filter(c => c.toLowerCase() !== 'currentcolor').map(colorInfo);
const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

function splitTop(value, separator = ',') {
  const out = [];
  let depth = 0, start = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === '(') depth++;
    else if (value[i] === ')') depth--;
    else if (!depth && value[i] === separator) { out.push(value.slice(start, i)); start = i + 1; }
  }
  out.push(value.slice(start));
  return out;
}

// 'error' for two different hues, 'warn' for what needs a person, '' for a neutral or one-hue gradient.
function judgeGradient(value) {
  let worst = '';
  for (const found of value.matchAll(/(repeating-)?(linear|radial|conic)-gradient\(/gi)) {
    let depth = 1, i = found.index + found[0].length;
    const start = i;
    for (; i < value.length && depth; i++) depth += value[i] === '(' ? 1 : value[i] === ')' ? -1 : 0;
    const body = value.slice(start, i - 1);
    const colors = colorsIn(body);
    const strong = colors.filter(c => c.chromatic && c.alpha > 0.05);
    const twoHues = strong.some(a => strong.some(b => hueGap(a.hue, b.hue) >= 25));
    const kind = found[2].toLowerCase();
    // A conic gradient with hard stops is how a pie chart is drawn.
    if (twoHues && kind !== 'conic') return 'error';
    if (twoHues || (strong.length && colors.some(c => c.alpha < 0.05)) || body.includes('var(')) worst = 'warn';
  }
  return worst;
}

function coloredShadow(value) {
  return splitTop(value).some(layer => {
    const colors = colorsIn(layer);
    if (!colors.some(c => c.chromatic && c.alpha > 0.05)) return false;
    const lengths = layer.replace(COLOR, ' ').match(/(?<![\w#.-])-?\d*\.?\d+(?:px|rem|em)?(?![\w%.])/g) || [];
    return lengths.length >= 3 && parseFloat(lengths[2]) > 0;
  });
}

// ---- reading a file into CSS blocks, class strings and visible text ----

const blank = text => text.replace(/[^\n]/g, ' ');

function lineIndex(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') starts.push(i + 1);
  return offset => {
    let low = 0, high = starts.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if (starts[mid] <= offset) low = mid; else high = mid - 1;
    }
    return low + 1;
  };
}

// A small CSS reader: blocks with their selector and declarations. Quotes and brackets are respected.
function cssBlocks(css, base, lineOf) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, blank);
  const root = { selector: '', declarations: [] };
  const blocks = [root], stack = [root];
  let start = 0, quote = '', depth = 0;
  const flush = end => {
    const piece = text.slice(start, end);
    const m = piece.match(/^(\s*)(--[\w-]+|[a-zA-Z-]+)\s*:\s*([\s\S]*)$/);
    if (m) stack[stack.length - 1].declarations.push({ prop: m[2].startsWith('--') ? m[2] : m[2].toLowerCase(), value: m[3].replace(/!important/i, '').trim(), line: lineOf(base + start + m[1].length) });
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === '\\') i++; else if (c === quote || c === '\n') quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth = Math.max(0, depth - 1);
    else if (depth) continue;
    else if (c === '{') {
      const block = { selector: (stack[stack.length - 1].selector + ' ' + text.slice(start, i).trim()).trim(), declarations: [] };
      blocks.push(block);
      stack.push(block);
      start = i + 1;
    } else if (c === ';' || c === '}') {
      flush(i);
      if (c === '}' && stack.length > 1) stack.pop();
      start = i + 1;
    }
  }
  flush(text.length);
  return blocks.filter(b => b.declarations.length);
}

function read(file) {
  const ext = extname(file).toLowerCase();
  const raw = readFileSync(file, 'utf8').replace(/\r/g, '');
  const lineOf = lineIndex(raw);
  const out = { file, raw, blocks: [], classes: [], visible: '' };
  if (ext === '.css') { out.blocks = cssBlocks(raw, 0, lineOf); return out; }

  const script = ext === '.jsx' || ext === '.tsx';
  let source = raw.replace(/<!--[\s\S]*?-->/g, blank);
  if (!script) {
    for (const m of source.matchAll(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi)) out.blocks.push(...cssBlocks(m[2], m.index + m[1].length, lineOf));
    source = source.replace(/<style\b[\s\S]*?<\/style>/gi, blank);
  }
  // Comments in script code. A // after a colon is a web address, not a comment.
  source = source.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|[^:"'`\\])\/\/.*$/gm, (m, keep) => keep + blank(m.slice(keep.length)));

  for (const m of source.matchAll(/(?<![\w-])style\s*=\s*(["'])([\s\S]*?)\1/g)) {
    out.blocks.push(...cssBlocks(m[2], m.index + m[0].indexOf(m[2]), lineOf));
  }
  // React style objects: style={{ marginTop: 13, fontWeight: 700 }}
  for (const m of source.matchAll(/style\s*=\s*\{\{([\s\S]*?)\}\}/g)) {
    const base = m.index + m[0].indexOf(m[1]);
    const declarations = [];
    for (const d of m[1].matchAll(/([a-zA-Z]+)\s*:\s*(?:(["'`])((?:(?!\2).)*)\2|(-?\d*\.?\d+))/g)) {
      const prop = d[1].replace(/[A-Z]/g, c => '-' + c.toLowerCase());
      let value = d[3] ?? d[4];
      if (d[4] !== undefined && /^(margin|padding|gap|row-gap|column-gap|letter-spacing)/.test(prop)) value += 'px';
      declarations.push({ prop, value, line: lineOf(base + d.index) });
    }
    if (declarations.length) out.blocks.push({ selector: 'style object', declarations });
  }
  // Class strings: class="..", className="..", and strings inside className={..} or class helpers.
  const addClasses = (text, offset) => out.classes.push({ text, line: lineOf(offset) });
  for (const m of source.matchAll(/(?<![\w-])(?:class|className)\s*=\s*(["'])([\s\S]*?)\1/g)) addClasses(m[2], m.index + m[0].indexOf(m[2]));
  for (const m of source.matchAll(/(?:(?:class|className)\s*=\s*\{|\b(?:cn|clsx|cva|twMerge|classNames)\()([^}]*?["'`][^}]*?)[})]/g)) {
    for (const s of m[1].matchAll(/(["'`])((?:(?!\1)[\s\S])*)\1/g)) addClasses(s[2], m.index + m[0].indexOf(s[0]));
  }
  out.visible = source.replace(/<(pre|code)\b[\s\S]*?<\/\1>/gi, blank);
  return out;
}

// ---- checks ----

const NEUTRAL = new Set(['slate', 'gray', 'grey', 'zinc', 'neutral', 'stone', 'white', 'black', 'transparent', 'current']);
const FAMILY = 'red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose';

function checkClasses(entry, add) {
  // Variants such as hover: or md: are dropped.
  const names = entry.text.split(/\s+/).filter(Boolean).map(c => c.replace(/^(?:[\w-]+(?:\[[^\]]*\])?:)+/, '').replace(/^!|!$/g, ''));
  const has = pattern => names.find(n => pattern.test(n));
  const at = entry.line;

  const gradient = has(/^bg-(gradient-to-|linear-|radial|conic)/);
  if (gradient && has(/^bg-clip-text$/)) add('error', 'gradient-text', at, gradient + ' bg-clip-text');
  else if (has(/^bg-clip-text$/)) add('error', 'gradient-text', at, 'bg-clip-text');
  if (has(/^bg-\[.*gradient\(/)) {
    const value = has(/^bg-\[.*gradient\(/).slice(4, -1).replace(/_/g, ' ');
    const verdict = judgeGradient(value);
    if (verdict) add(verdict, 'gradient', at, value);
  } else if (gradient) {
    const stops = names.filter(n => /^(from|via|to)-/.test(n) && !/^(from|via|to)-\d/.test(n));
    const families = new Set(), unknown = [];
    for (const stop of stops) {
      const value = stop.replace(/^(from|via|to)-/, '').split('/')[0];
      const family = value.split('-')[0];
      if (new RegExp('^(' + FAMILY + ')$').test(family)) families.add(family);
      else if (value.startsWith('[')) { const c = colorsIn(value)[0]; if (c?.chromatic) families.add('hue' + Math.round(c.hue / 30)); }
      else if (!NEUTRAL.has(family)) unknown.push(stop);
    }
    if (families.size > 1) add('error', 'gradient', at, gradient + ' ' + stops.join(' '));
    else if (unknown.length || families.size) add('warn', 'gradient', at, 'check that this gradient stays inside one hue: ' + stops.join(' '));
  }

  const colored = has(new RegExp('^(drop-)?shadow-(' + FAMILY + ')-\\d+'));
  if (colored) add('error', 'glow', at, colored);
  for (const n of names) {
    const m = n.match(/^(?:drop-)?(?:text-)?shadow-\[(.+)\]$/);
    if (m && coloredShadow(m[1].replace(/_/g, ' '))) add('error', 'glow', at, n);
  }
  if (has(/^uppercase$/) && has(/^tracking-(wide|wider|widest|\[(?!-|0[a-z]*\]))/)) add('error', 'uppercase-tracking', at, 'uppercase with ' + has(/^tracking-/));
  const heavy = has(/^font-(bold|extrabold|black|\[[789]00\])$/);
  if (heavy) add('error', 'heavy-weight', at, heavy);
  if (has(/^transition-all$/)) add('error', 'transition-all', at, 'transition-all');
  // A pulse is the usual loading skeleton, and the code alone cannot tell. A person judges it.
  const loop = has(/^animate-(pulse|ping|bounce)$/);
  if (loop) add(loop === 'animate-pulse' ? 'warn' : 'error', 'infinite-animation', at, loop);
  for (const n of names) {
    const arbitrary = n.match(/^-?(?:[mp][trblxyse]?|gap(?:-[xy])?|space-[xy])-\[(-?\d*\.?\d+)px\]$/);
    if (arbitrary && offGrid(Math.abs(parseFloat(arbitrary[1])), entry.spacing)) add('error', 'spacing', at, n);
    const half = n.match(/^-?(?:[mp][trblxyse]?|gap(?:-[xy])?|space-[xy])-([1-9]\d*\.5)$/);
    if (half && !entry.spacing.has(parseFloat(half[1]) * 4)) add('warn', 'spacing', at, n + ' is ' + parseFloat(half[1]) * 4 + 'px, fine only inside a small control');
  }
}

const offGrid = (px, tokens) => px % 4 !== 0 && px !== 1 && px !== 2 && !tokens.has(px);

function checkBlock(block, tokens, spacing, add) {
  if (/@font-face/i.test(block.selector)) return;
  const declarations = block.declarations.map(d => ({ ...d, full: expand(d.value, tokens) }));
  const find = pattern => declarations.find(d => pattern.test(d.prop));
  const clip = declarations.find(d => /^(-webkit-)?background-clip$/.test(d.prop) && /\btext\b/.test(d.value));
  if (clip) add('error', 'gradient-text', clip.line, clip.prop + ': text');
  const upper = declarations.find(d => d.prop === 'text-transform' && d.value === 'uppercase');
  const track = find(/^letter-spacing$/);
  if (upper && track && parseFloat(track.full) > 0) add('error', 'uppercase-tracking', upper.line, 'uppercase with letter-spacing ' + track.value, [track.line]);

  for (const d of declarations) {
    const { prop, value, full, line } = d;
    if (prop.startsWith('--')) {
      if (/gradient\(/i.test(full) && judgeGradient(full) === 'error') add('warn', 'gradient', line, prop + ' holds a gradient between two hues');
      continue;
    }
    if (/^(background|background-image|border-image|border-image-source|mask|-webkit-mask)$|^background/.test(prop) && !prop.startsWith('mask') && /gradient\(/i.test(full)) {
      const verdict = clip ? '' : judgeGradient(full);
      if (verdict) add(verdict, 'gradient', line, prop + ': ' + value);
    }
    if (/^(-webkit-)?box-shadow$|^text-shadow$/.test(prop) && coloredShadow(full)) add('error', 'glow', line, prop + ': ' + value);
    if (prop === 'filter') {
      for (const m of full.matchAll(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g)) if (coloredShadow(m[1])) add('error', 'glow', line, 'filter: ' + value);
      const blur = full.match(/blur\((\d+)px\)/);
      if (blur && Number(blur[1]) >= 40) add('warn', 'glow', line, 'a large blur is often a decorative blob: ' + value);
    }
    if ((prop === 'font-weight' && /^([789]\d\d|1000|bold|bolder)$/.test(full)) || (prop === 'font' && /(^|\s)([789]00|bold|bolder)(\s|$)/.test(full))) add('error', 'heavy-weight', line, prop + ': ' + value);
    if (prop === 'transition' || prop === '-webkit-transition') {
      const layers = splitTop(full).map(l => l.trim());
      const all = layers.some(l => /(^|\s)all(\s|$)/.test(l));
      const unnamed = layers.some(l => {
        const words = l.replace(/[\w-]+\([^)]*\)/g, ' ').split(/\s+/).filter(Boolean);
        return words.length && !l.includes('var(') && words.every(w => /^(-?\d*\.?\d+m?s|ease|ease-in|ease-out|ease-in-out|linear|step-start|step-end|allow-discrete)$/.test(w));
      });
      if (all || unnamed) add('error', 'transition-all', line, prop + ': ' + value + (all ? '' : ' (no property named, so it means all)'));
    }
    if (prop === 'transition-property' && /(^|[\s,])all($|[\s,])/.test(full)) add('error', 'transition-all', line, prop + ': ' + value);
    if ((prop === 'animation' || prop === 'animation-iteration-count') && /\binfinite\b/.test(full)) {
      const name = find(/^animation-name$/)?.value || '';
      add(LOADING.test(block.selector + ' ' + full + ' ' + name) ? 'warn' : 'error', 'infinite-animation', line, prop + ': ' + value);
    }
    if (/^(margin|padding)(-(top|right|bottom|left|block|inline)(-(start|end))?)?$|^(grid-)?(row-|column-)?gap$/.test(prop) && !/calc\(|clamp\(|min\(|max\(/.test(value)) {
      // Values that come from var() are token values, so only the written numbers are read.
      const bad = [...value.replace(/var\([^)]*\)/g, ' ').matchAll(/(-?\d*\.?\d+)px/g)].map(m => Math.abs(parseFloat(m[1]))).filter(px => offGrid(px, spacing));
      if (bad.length) add('error', 'spacing', line, prop + ': ' + value);
    }
  }
}

function checkEmoji(visible, add) {
  visible.split('\n').forEach((text, i) => {
    const marks = (text.match(/\p{Extended_Pictographic}\uFE0F?/gu) || []).filter(m => !/^[\u00a9\u00ae\u2122\u2194-\u21aa]/.test(m));
    if (!marks.length) return;
    const sure = marks.filter(m => m.endsWith('\uFE0F') || /\p{Emoji_Presentation}/u.test(m));
    if (sure.length) add('error', 'emoji', i + 1, sure.join(' '));
    else add('warn', 'emoji', i + 1, marks.join(' ') + ' is a symbol that some systems draw as emoji');
  });
}

// ---- run ----

const args = process.argv.slice(2);
let configArg = '', base = '';
const allowed = new Set(), targets = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--config') configArg = args[++i] || '';
  else if (args[i] === '--allow') (args[++i] || '').split(',').filter(Boolean).forEach(r => allowed.add(r.trim()));
  else if (args[i] === '--changed') {
    base = args[++i] || '';
    if (!base || base.startsWith('-')) { console.error('slopcheck: give a commit or branch after --changed'); process.exit(2); }
  } else targets.push(args[i]);
}
if (!targets.length && !base) { console.error('usage: node slopcheck.mjs [--config <path>] [--allow <rules>] <file or folder> [more] | --changed <base> [paths]'); process.exit(2); }

const configPath = findConfig(configArg);
const configText = existsSync(configPath) ? readFileSync(configPath, 'utf8') : '';
console.log('slopcheck: config ' + configPath);
listSetting(configText, 'slopAllow').forEach(r => allowed.add(r));
for (const rule of allowed) if (!RULES[rule]) { console.error('slopcheck: unknown rule "' + rule + '". Rules: ' + Object.keys(RULES).join(', ')); process.exit(2); }
const ignored = listSetting(configText, 'slopIgnorePaths').map(p => p.replace(/\\/g, '/').replace(/^\.?\/|\/$/g, ''));
const isIgnored = path => {
  const slashed = '/' + relative(process.cwd(), path).split(sep).join('/') + '/';
  return ignored.some(entry => slashed.includes('/' + entry + '/'));
};

function collect(target, out) {
  if (statSync(target).isDirectory()) {
    for (const name of readdirSync(target)) if (!SKIP_DIRS.has(name)) collect(join(target, name), out);
  } else if (EXTENSIONS.has(extname(target).toLowerCase()) && !isIgnored(target)) out.push(target);
}

const git = list => execFileSync('git', list, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const files = [];
const changedLines = new Map();
if (base) {
  try {
    const top = git(['rev-parse', '--show-toplevel']).trim();
    const scope = targets.length ? targets : [top];
    const names = [
      ...git(['diff', '--name-only', '--diff-filter=d', '-z', base, '--', ...scope]).split('\0'),
      ...git(['ls-files', '--others', '--exclude-standard', '--full-name', '-z', '--', ...scope]).split('\0'),
    ].filter(Boolean);
    const untracked = new Set(git(['ls-files', '--others', '--exclude-standard', '--full-name', '-z', '--', ...scope]).split('\0'));
    for (const name of new Set(names)) {
      const path = resolve(top, name);
      if (name.startsWith('trackers/') || !EXTENSIONS.has(extname(name).toLowerCase()) || !existsSync(path) || isIgnored(path)) continue;
      files.push(path);
      if (untracked.has(name)) continue;
      const lines = new Set();
      for (const m of git(['diff', '-U0', base, '--', path]).matchAll(/^@@ [^+]*\+(\d+)(?:,(\d+))? @@/gm)) {
        for (let n = 0; n < Number(m[2] ?? 1); n++) lines.add(Number(m[1]) + n);
      }
      changedLines.set(path, lines);
    }
  } catch (error) {
    console.error('slopcheck: git failed: ' + String(error.stderr || error.message).split('\n')[0]);
    process.exit(2);
  }
} else {
  for (const target of targets) {
    if (!existsSync(target)) { console.error('slopcheck: not found: ' + target); process.exit(2); }
    collect(resolve(target), files);
  }
}

const parsed = files.map(read);
// Tokens come from the checked files and from stylesheets they import by a relative link.
const linked = [];
for (const entry of parsed) {
  for (const m of entry.raw.matchAll(/(?:href\s*=\s*|@import\s+(?:url\()?)["']([^"':]+\.css)["']/g)) {
    const path = resolve(dirname(entry.file), m[1]);
    if (existsSync(path) && !files.includes(path)) linked.push(read(path));
  }
}
const tokens = new Map(), spacing = new Set();
for (const entry of [...parsed, ...linked]) {
  for (const block of entry.blocks) {
    for (const d of block.declarations) {
      if (!d.prop.startsWith('--')) continue;
      if (!tokens.has(d.prop)) tokens.set(d.prop, d.value);
      if (/space|spacing|gap|pad|margin|gutter/i.test(d.prop)) for (const m of d.value.matchAll(/(\d*\.?\d+)px/g)) spacing.add(parseFloat(m[1]));
    }
  }
}

const errors = [], warnings = [];
for (const entry of parsed) {
  const shown = relative(process.cwd(), entry.file).split(sep).join('/') || entry.file;
  const fileAllow = new Set(), lineAllow = new Map(), seen = new Set();
  entry.raw.split('\n').forEach((text, i) => {
    const m = text.match(/slop-allow(-file)?\s+([a-z-]+)\s*(?::\s*(.*?))?\s*(?:\*\/|-->|$)/);
    if (!m) return;
    if (!RULES[m[2]] || !m[3] || !/[a-z]{3}/i.test(m[3])) { errors.push(`${shown}:${i + 1} allow-comment ${m[0].trim()} | write slop-allow <rule>: <reason>, with a known rule and a reason`); return; }
    if (m[1]) fileAllow.add(m[2]);
    else for (const n of [i + 1, i + 2]) lineAllow.set(n + ' ' + m[2], true);
  });
  const add = (level, rule, line, detail, also = []) => {
    if (allowed.has(rule) || fileAllow.has(rule) || [line, ...also].some(n => lineAllow.has(n + ' ' + rule))) return;
    const key = level + rule + line + detail;
    if (seen.has(key)) return;
    seen.add(key);
    const short = detail.replace(/\s+/g, ' ').slice(0, 100);
    const lines = changedLines.get(entry.file);
    const old = lines && ![line, ...also].some(n => lines.has(n));
    const text = `${shown}:${line} ${rule} ${short} | ${RULES[rule]}`;
    if (level === 'error' && !old) errors.push(text);
    else warnings.push(text + (old ? ' (line not changed here)' : ''));
  };
  for (const block of entry.blocks) checkBlock(block, tokens, spacing, add);
  for (const classes of entry.classes) checkClasses({ ...classes, spacing }, add);
  if (entry.visible) checkEmoji(entry.visible, add);
}

if (warnings.length) console.log(`\nWarnings, for a person to judge. They do not fail the check:\n${warnings.join('\n')}`);
if (errors.length) {
  console.log(`\nFindings:\n${errors.join('\n')}`);
  console.log(`\n${errors.length} finding(s) and ${warnings.length} warning(s) in ${files.length} file(s).`);
  process.exit(1);
}
console.log(`Clean. ${files.length} file(s) checked, ${warnings.length} warning(s).`);
