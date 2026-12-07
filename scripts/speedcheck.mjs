#!/usr/bin/env node
// Speed check for team-skill. Says whether the real diff is small and harmless enough for the tiny
// speed, which runs no subagent. It fails closed: anything it cannot classify is not eligible.
// No dependencies. Node 18 or newer.
//
//   node speedcheck.mjs <repo> --base <ref> [--files a,b]
//
// Reads the diff from the merge base of <ref> and HEAD to the commit, the index and the working tree,
// plus untracked files. --files names the files the run means to change: any other changed file fails.
// It never narrows what is checked. Untracked files under .claude/team-skill/ are left out.
//
// Allowed: text people read, class and style values, a few drawing attributes, plain CSS looks,
// and image or font assets. Everything else in a file must stay the same, token for token.
// Limits come from speed.tiny in config.yml. Risky paths come from built-in names, riskyPaths in
// config.yml and paths in backticks under "Critical path" in project.md.
//
// Exit code 0 eligible, 3 not eligible (reasons listed), 2 bad use.

import { readFileSync, existsSync, lstatSync } from 'node:fs';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const CSS_EXT = new Set(['.css', '.scss', '.less']);
const MARKUP_EXT = new Set(['.html', '.vue', '.svelte']);
const SCRIPT_EXT = new Set(['.js', '.jsx', '.tsx', '.mjs', '.ts']);
const ASSET_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.ico', '.woff', '.woff2', '.svg']);
const MANIFEST = /^(package(-lock)?\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-(lock|workspace)\.yaml|bun\.lockb?|composer\.(json|lock)|Gemfile(\.lock)?|requirements.*\.txt|Pipfile(\.lock)?|poetry\.lock|pyproject\.toml|go\.(mod|sum)|Cargo\.(toml|lock)|pom\.xml|build\.gradle(\.kts)?|pubspec\.(yaml|lock))$/i;
const RISKY_WORDS = new Set(('api apis server servers backend db database databases migration migrations schema schemas model models ' +
  'auth authentication authorization login logout signin signup register password passwords session sessions oauth otp token tokens ' +
  'payment payments pay billing checkout money wallet invoice invoices pricing price prices subscription subscriptions order orders ' +
  'security permission permissions middleware critical secret secrets env actions webhook webhooks consent').split(' '));

// ---- text safety ----

const HIDDEN_CHARS = /[\u00ad\u061c\u180e\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;
const LINKISH = /https?:|ftp:|javascript:|data:|vbscript:|mailto:|tel:|\/\/\S|www\.|[\p{L}\p{N}-]{2,}[.。．]\p{L}{2,}|\S@\S+\.\w/iu;
const MONEY = /[$€£₹¥]\s*\d|\d\s*(usd|eur|inr|gbp|rs\b|[$€£₹¥%])|\d{7,}|(\d[\s-]){7,}/i;

function badText(value) {
  if (!value.replace(/&nbsp;|\s/g, '')) return 'the text is emptied';
  if (HIDDEN_CHARS.test(value)) return 'hidden or direction control characters';
  if (/&#|\\[xu0-7]/.test(value)) return 'character escapes in text';
  if (/&(period|colon|sol|commat);/i.test(value)) return 'entities that can spell a link';
  if (/<[a-z!\/?%]|%>|\{\{|\$\{/i.test(value)) return 'markup or template code in text';
  if (LINKISH.test(value)) return 'the new text holds a link, domain or address';
  if (MONEY.test(value)) return 'the new text holds a price, percentage or long number';
  return '';
}

const BAD_CLASS = /^(hidden|invisible|collapse|sr-only|d-none|disabled|absolute|fixed|sticky|relative|static|inset|top|bottom|left|right|start|end|z|opacity-(0|5|10|20)|overflow|truncate|line-clamp|clip|mask|content|scale-0|translate|transform|text-transparent|bg-transparent)(-|$)|^(w|h|max-w|max-h|size|text|leading)-(0|px|\[0[a-z%]*\])$|^(basis|order|float)-|pointer-events|hide|invisible|offscreen|off-screen|overlay|modal|disabled|collapsed|^js-|^is-|^has-/i;

// Classes that fade, shrink or remove an element and that BAD_CLASS does not name.
const FADING_CLASS = /^(([a-z]+-)?opacity-(0|5|10|20)|scale(-[xy])?-[0-4]?\d|blur|brightness|contrast-0|fade|contents)(-|$)/i;

// An arbitrary value is allowed only as a hex colour or a modest length. A spacing step stops at 96.
function oddSize(bare) {
  const step = bare.match(/^(?:[mp][trblxyse]?|gap(?:-[xy])?|space-[xy])-(\d+(?:\.\d+)?)$/);
  if (step) return Number(step[1]) > 96;
  if (!bare.includes('[')) return false;
  const m = bare.match(/^([a-z-]+)-\[(?:#(?:[0-9a-f]{3}|[0-9a-f]{6})|(\d*\.?\d+)(px|rem|em))\]$/i);
  if (!m) return true;
  if (!m[3]) return false;
  const px = Number(m[2]) * (m[3].toLowerCase() === 'px' ? 1 : 16);
  return px > 640 || (px < 8 && /^(w|h|min|max|size|basis|grid|auto|text|leading)\b/.test(m[1]));
}

function badClasses(before, after) {
  const split = v => v.split(/\s+/).filter(Boolean);
  const a = split(before), b = split(after);
  const faint = /(^|:)(text|fill|stroke|decoration|from|to|via)-[^:]*\/(0|5|10|20)$|\[#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)\]|(^|:)text-\[[1-7](\.\d+)?(px|pt)\]|\[[2-9]\d\d(\.\d+)?px\]|(^|:)d-|hidden/i;
  const changed = [...a.filter(c => !b.includes(c)), ...b.filter(c => !a.includes(c))];
  for (const name of changed) {
    if (!/^[\w:./#%[\]()!,-]+$/.test(name) || /url\(|\[[a-z-]+:|\[-|\d{4,}/i.test(name) || HIDDEN_CHARS.test(name)) return 'class "' + name + '" is not a plain style class';
    if (faint.test(name)) return 'class "' + name + '" can hide, shrink or push away an element';
    const bare = name.replace(/^(?:[\w-]+(?:\[[^\]]*\])?:)+/, '').replace(/^!|!$/g, '');
    if (bare.startsWith('-') || BAD_CLASS.test(bare) || FADING_CLASS.test(bare) || oddSize(bare)) return 'class "' + name + '" can hide, move, cover or disable an element';
  }
  return '';
}

// ---- CSS ----

const CSS_PROPS = /^(color|background|background-color|border(-(top|right|bottom|left))?(-(color|width|style))?|border(-(top|bottom)-(left|right))?-radius|outline-color|margin(-(top|right|bottom|left|block|inline)(-(start|end))?)?|padding(-(top|right|bottom|left|block|inline)(-(start|end))?)?|gap|row-gap|column-gap|font|font-(family|size|weight|style|variant)|line-height|letter-spacing|text-align|text-decoration(-color)?|text-transform|text-underline-offset|box-shadow|opacity|fill|stroke|stroke-width|accent-color|caret-color)$/;

function badDeclaration({ prop, value }) {
  const v = value.replace(/\s*!important\s*$/i, '').trim().toLowerCase();
  const shown = prop + ': ' + value;
  if (!CSS_PROPS.test(prop) && !prop.startsWith('--')) return 'CSS "' + shown + '" is outside the plain look properties';
  if (/url\(|`|@|\\|expression|calc\(|image|attr\(|[{}<]|&/.test(v) || HIDDEN_CHARS.test(v)) return 'CSS "' + shown + '" loads or computes something';
  if (/(^|[\s(,])-\.?\d/.test(v)) return 'CSS "' + shown + '" uses a negative value';
  if (/\btransparent\b|#(?:[0-9a-f]{3}0|[0-9a-f]{6}00)\b|(rgba?|hsla?)\([^)]*[,/]\s*0*(\.0+)?%?\s*\)|\/\s*0*(\.[0-4]\d*)?%?\s*\)/.test(v)) return 'CSS "' + shown + '" can make something invisible';
  if (/\d\.?e[+-]?\d/.test(v.replace(/#[0-9a-f]+\b/g, ' '))) return 'CSS "' + shown + '" uses exponent numbers';
  if (/\/\s*[0-4]?\d%\s*\)/.test(v)) return 'CSS "' + shown + '" can make something invisible';
  for (const m of v.replace(/#[0-9a-f]+\b|(rgb|hsl|oklch|oklab)a?\([^)]*\)/g, ' ').matchAll(/(\d*\.?\d+)([a-z%]+)?/g)) {
    const n = Number(m[1]), unit = m[2] || '';
    if (unit && !/^(px|rem|em|vw|vh|vmin|vmax|%|pt|ch|deg|ms|s)$/.test(unit)) return 'CSS "' + shown + '" uses a unit this check does not read';
    if (prop === 'font-weight') continue;
    if (((unit === 'px' || unit === 'pt') && n > 200) || (/^(r?em|ch)$/.test(unit) && n > 12) || (/^v/.test(unit) && n > 20) || (unit === '%' && n > 200) || (!unit && n > 1000)) return 'CSS "' + shown + '" is large enough to cover or push away content';
  }
  if (prop === 'box-shadow' && [...v.replace(/#[0-9a-f]+\b/g, ' ').matchAll(/(\d*\.?\d+)(px|pt|rem|em|ch|vw|vh|vmin|vmax|%)/g)].some(m => /^(v|%)/.test(m[2]) || Number(m[1]) > (/^p/.test(m[2]) ? 64 : 4))) return 'CSS "' + shown + '" is a shadow large enough to cover content';
  if (prop === 'opacity' && !(parseFloat(v) >= (v.endsWith('%') ? 50 : 0.5))) return 'CSS "' + shown + '" hides or fades an element';
  if (prop === 'line-height' && /^\d*\.?\d+$/.test(v) && Number(v) > 4) return 'CSS "' + shown + '" pushes lines far apart';
  if (prop === 'font-size' || prop === 'font') {
    const least = { px: 8, pt: 6, rem: 0.5, em: 0.5, '%': 50 };
    for (const m of v.matchAll(/(\d*\.?\d+)(px|pt|rem|em|%)/g)) {
      if (Number(m[1]) < least[m[2]]) return 'CSS "' + shown + '" makes text unreadably small';
    }
  }
  if (prop === 'font-size' || prop === 'line-height' || prop === 'font') {
    if (/(^|[\s/])0*\.?0+(px|r?em|%|pt)?($|[\s/])/.test(v) || /(^|[\s/])[1-7](\.\d+)?(px|pt)($|[\s/])/.test(v) || /(^|[\s/])0?\.[0-4]\d*(r?em)?($|[\s/])/.test(v)) return 'CSS "' + shown + '" makes text unreadably small';
  }
  if (prop.startsWith('--') && !/^(#[0-9a-f]{3,8}|(rgb|hsl|oklch|oklab)a?\([^()]*\)|\d*\.?\d+(px|rem|em|%)?|[\d.]+\s+[\d.]+%\s+[\d.]+%)$/.test(v)) return 'CSS "' + shown + '" is a variable that is not a color or a length';
  return '';
}

// A flat list of items: selectors, block ends, declarations, comments and anything else.
function cssItems(css, sass) {
  const items = [];
  let buffer = '', quote = '', depth = 0;
  const push = (end) => {
    const piece = buffer.trim();
    buffer = '';
    if (end === '{') { items.push({ kind: 'open', v: piece.replace(/\s+/g, ' ') }); return; }
    if (piece) {
      const m = piece.match(/^(--[\w-]+|[a-zA-Z-]+)\s*:\s*([\s\S]+)$/);
      items.push(m ? { kind: 'decl', prop: m[1].startsWith('--') ? m[1] : m[1].toLowerCase(), value: m[2].replace(/\s+/g, ' '), v: piece.replace(/\s+/g, ' ') } : { kind: 'raw', v: piece });
    }
    if (end === '}') items.push({ kind: 'close', v: '}' });
  };
  for (let i = 0; i < css.length; i++) {
    const c = css[i];
    if (quote) {
      buffer += c;
      if (c === '\\') buffer += css[++i] ?? '';
      else if (c === quote) quote = '';
      else if (c === '\n') throw new Error('an open string in CSS');
      continue;
    }
    if (c === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end < 0) throw new Error('an open comment in CSS');
      push(''); items.push({ kind: 'comment', v: css.slice(i, end + 2) }); i = end + 1;
    } else if (sass && !depth && c === '/' && css[i + 1] === '/') {
      let end = css.indexOf('\n', i);
      if (end < 0) end = css.length;
      push(''); items.push({ kind: 'comment', v: css.slice(i, end) }); i = end;
    } else if (c === '\\') buffer += c + (css[++i] ?? '');
    else if (c === '"' || c === "'") { quote = c; buffer += c; }
    else if (c === '(') { depth++; buffer += c; }
    else if (c === ')') { depth--; buffer += c; }
    else if (!depth && (c === '{' || c === '}' || c === ';')) push(c);
    else buffer += c;
  }
  if (quote || depth) throw new Error('unbalanced CSS');
  push('');
  return items;
}

// The items that are in only one of the two lists, keeping order (longest common subsequence).
function changedItems(a, b) {
  const key = x => x.kind + '\0' + x.v;
  if (a.length * b.length > 4e6) throw new Error('the file is too large to compare');
  const n = a.length, m = b.length;
  const table = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) table[i][j] = key(a[i]) === key(b[j]) ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
  const out = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && key(a[i]) === key(b[j])) { i++; j++; }
    else if (j >= m || (i < n && table[i + 1][j] >= table[i][j + 1])) out.push(a[i++]);
    else out.push(b[j++]);
  }
  return out;
}

function compareCss(before, after, sass, reasons) {
  const changed = changedItems(cssItems(before, sass), cssItems(after, sass));
  for (const item of changed) {
    if (item.kind !== 'decl') { reasons.push('CSS changes more than declarations: "' + item.v.slice(0, 60) + '"'); return; }
    const bad = badDeclaration(item);
    if (bad) { reasons.push(bad); return; }
  }
}

// ---- reading scripts and markup into tokens ----

const RAW = new Set('script style textarea title noscript iframe xmp noembed noframes plaintext'.split(' '));
const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));

function lex(source, mode) {
  const markup = mode === 'markup';
  const jsx = mode === 'jsx';
  const tokens = [];
  const stack = []; // open elements, to know whether a text node is really shown
  let i = 0, newline = false;
  const fail = why => { throw new Error(why + ' near line ' + source.slice(0, i).split('\n').length); };
  const add = token => { token.line = source.slice(0, i).split('\n').length; tokens.push(token); return token; };
  const addJs = (t, v) => { add({ t, v, nl: newline }); newline = false; };
  const match = re => { re.lastIndex = i; const m = re.exec(source); if (m) i = re.lastIndex; return m; };
  const shown = () => !stack.some(e => e.silent);

  function skipSpace() {
    const m = match(/\s+/y);
    if (m && m[0].includes('\n')) newline = true;
  }

  function comment() {
    if (source.startsWith('//', i)) { addJs('com', match(/\/\/[^\n]*/y)[0]); return true; }
    if (source.startsWith('/*', i)) {
      const end = source.indexOf('*/', i + 2);
      if (end < 0) fail('open comment');
      addJs('com', source.slice(i, end + 2)); i = end + 2; return true;
    }
    return false;
  }

  function quoted() {
    const q = source[i];
    let j = i + 1;
    for (; source[j] !== q; j++) {
      if (j >= source.length || source[j] === '\n') fail('open string');
      if (source[j] === '\\') j++;
    }
    const v = source.slice(i + 1, j);
    i = j + 1;
    return v;
  }

  function template() {
    const start = i++;
    for (; source[i] !== '`'; i++) {
      if (i >= source.length) fail('open template');
      if (source[i] === '\\') i++;
      else if (source.startsWith('${', i)) {
        i += 2;
        const mark = tokens.length, saved = newline;
        code(true);
        tokens.length = mark; newline = saved; i--;
      }
    }
    i++;
    return source.slice(start + 1, i - 1);
  }

  const lastCode = () => { for (let k = tokens.length - 1; k >= 0; k--) if (tokens[k].t !== 'com') return tokens[k]; return null; };
  function expectsValue() {
    const p = lastCode();
    if (!p) return true;
    if (p.t === 'p') return !/^[)\]]$/.test(p.v);
    if (p.t === 'id') return /^(return|default|yield|case|typeof|await|else|do|in|of|void|delete|throw|new)$/.test(p.v);
    return p.t === 'tagend' || p.t === 'bopen';
  }

  // Script code. With inBrace it stops after the matching closing brace.
  function code(inBrace) {
    let depth = 0;
    while (i < source.length) {
      skipSpace();
      if (i >= source.length) break;
      const c = source[i];
      if (comment()) continue;
      if (c === '"' || c === "'") { const v = quoted(); addJs('str', v); tokens[tokens.length - 1].q = c; continue; }
      if (c === '`') { addJs('tpl', template()); continue; }
      if (c === '<' && jsx && expectsValue() && /[A-Za-z>]/.test(source[i + 1] || '')) { element(); continue; }
      if (c === '/' && expectsValue()) {
        const m = match(/\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/y);
        if (m) { addJs('re', m[0]); continue; }
      }
      const word = match(/[\p{L}\p{N}_$#@]+/uy);
      if (word) { addJs('id', word[0]); continue; }
      if (c === '{') depth++;
      if (c === '}') {
        if (!depth) { if (inBrace) { i++; return; } fail('unbalanced brace'); }
        depth--;
      }
      addJs('p', c); i++;
    }
    if (inBrace || depth) fail('unbalanced brace');
  }

  // A {...} in a tag or between tags. A lone string is returned so it can be treated as a value.
  function braces() {
    add({ t: 'bopen', v: '{' }); i++;
    const mark = tokens.length;
    newline = false;
    code(true);
    newline = false;
    add({ t: 'bclose', v: '}' });
    return tokens.slice(mark, -1);
  }
  const literal = inner => inner.length === 1 && (inner[0].t === 'str' || (inner[0].t === 'tpl' && !inner[0].v.includes('${'))) ? inner[0] : null;

  function styleObject(inner) {
    if (inner[0]?.v !== '{' || inner.at(-1)?.v !== '}') return null;
    const body = inner.slice(1, -1), decls = [];
    for (let k = 0; k < body.length;) {
      const key = body[k];
      if (!(key.t === 'id' || key.t === 'str') || body[k + 1]?.v !== ':') return null;
      k += 2;
      let value = '';
      if (body[k]?.t === 'str') value = body[k++].v;
      else {
        if (body[k]?.v === '-') value = body[k++].v;
        if (!/^\d+$/.test(body[k]?.v || '')) return null;
        value += body[k++].v;
        if (body[k]?.v === '.' && /^\d+$/.test(body[k + 1]?.v || '')) { value += '.' + body[k + 1].v; k += 2; }
      }
      const prop = key.v.startsWith('--') ? key.v : key.v.replace(/[A-Z]/g, ch => '-' + ch.toLowerCase());
      if (/^-?[\d.]+$/.test(value) && !/^(opacity|font-weight|line-height)$/.test(prop) && !prop.startsWith('--')) value += 'px';
      decls.push({ kind: 'decl', prop, value, v: prop + ': ' + value });
      if (k < body.length) { if (body[k].v !== ',') return null; k++; }
    }
    return decls;
  }

  function attributeKind(element, name) {
    const n = name.toLowerCase();
    if (n === 'class' || n === 'classname') return 'class';
    if (n === 'style') return 'style';
    if (/^(title|alt|placeholder|label|aria-label|aria-description)$/.test(n)) return 'text';
    if (/^(path|svg|circle|rect|line|polyline|polygon|ellipse|g)$/.test(element) && /^(d|points|fill|stroke|stroke-?width|viewbox|cx|cy|r|rx|ry|x|y|x1|x2|y1|y2)$/.test(n)) return 'draw';
    return '';
  }

  function element() {
    i++;
    const name = match(/[A-Za-z][\w.:-]*/y)?.[0] || '';
    const tag = name.toLowerCase();
    add({ t: 'tag', v: name, nl: newline });
    newline = false;
    const attrs = new Set();
    let selfClosed = false;
    for (;;) {
      match(/\s+/y);
      if (i >= source.length) fail('open tag');
      if (source.startsWith('/>', i)) { i += 2; selfClosed = !(markup && RAW.has(tag)); break; }
      if (source[i] === '>') { i++; break; }
      if (!markup && comment()) { newline = false; continue; }
      if (source[i] === '{') { braces(); continue; }
      if (source[i] === '/' && markup) { add({ t: 'p', v: '/' }); i++; continue; }
      const attr = match(markup ? /[^\s=/>"'<{]+/y : /[A-Za-z_][\w:.-]*/y)?.[0];
      if (!attr) fail('a tag this check cannot read');
      attrs.add(attr.toLowerCase());
      add({ t: 'attr', v: attr });
      match(/\s*/y);
      if (source[i] !== '=') continue;
      i++; match(/\s*/y);
      const kind = attributeKind(name, attr);
      if (source[i] === '"' || source[i] === "'") {
        const end = source.indexOf(source[i], i + 1);
        if (end < 0) fail('open attribute');
        const value = source.slice(i + 1, end);
        add({ t: 'val', v: value, safe: value.includes('{') ? '' : kind, name: attr }); i = end + 1;
      } else if (source[i] === '{') {
        const mark = tokens.length;
        const inner = braces();
        const one = literal(inner);
        if (one && kind && kind !== 'style') one.safe = kind;
        const decls = kind === 'style' && !markup ? styleObject(inner) : null;
        if (decls) { tokens.length = mark; add({ t: 'styleobj', v: JSON.stringify(decls), decls, safe: 'styleobj' }); }
      } else {
        const bare = match(/[^\s>]+/y)?.[0];
        if (!bare) fail('an attribute without a value');
        add({ t: 'bare', v: bare });
      }
    }
    add({ t: 'tagend', v: selfClosed ? '/>' : '>' });
    if (selfClosed || (markup && VOID.has(tag))) return;
    // Another template language (pug and the like) is code, not text.
    if (markup && tag === 'template' && attrs.has('lang')) fail('a template in another language');
    const silent = (RAW.has(tag) && tag !== 'title') || (tag === 'option' && !attrs.has('value'));
    stack.push({ tag, silent });
    if (markup && RAW.has(tag)) {
      const end = new RegExp('</' + tag + '(?=[\\s/>])', 'gi');
      end.lastIndex = i;
      const found = end.exec(source);
      if (!found) fail('open ' + tag);
      add({ t: tag === 'style' ? 'css' : 'rawtext', v: source.slice(i, found.index), safe: tag === 'style' ? 'css' : tag === 'title' ? 'text' : '' });
      i = found.index;
    }
    if (!markup) children(name);
  }

  function closeTag() {
    const m = match(/<\/\s*([A-Za-z][\w.:-]*)?\s*>/y);
    if (!m) fail('a closing tag this check cannot read');
    const name = (m[1] || '').toLowerCase();
    add({ t: 'close', v: m[1] || '' });
    const at = stack.map(e => e.tag).lastIndexOf(name);
    if (at >= 0) stack.length = at;
    return m[1] || '';
  }

  function textRun() {
    const m = match(markup ? /(?:[^<{]|<(?![A-Za-z/!?]))+/y : /[^<{}>]+/y);
    if (!m) fail('text this check cannot read');
    const value = m[0];
    if (!value.trim()) {
      if (!value.includes('\n') && !markup) add({ t: 'space', v: ' ' });
      return;
    }
    add({ t: 'text', v: value.replace(/\s+/g, ' ').trim(), safe: shown() && !(markup && /@\s*[a-z{]|<|%>/i.test(value)) ? 'text' : '' });
  }

  function children(name) {
    for (;;) {
      if (i >= source.length) fail('an element that never closes');
      if (source.startsWith('</', i)) {
        if (closeTag() !== name) fail('closing tags do not match');
        return;
      }
      if (source[i] === '<') element();
      else if (source[i] === '{') {
        const one = literal(braces());
        if (one && shown()) one.safe = 'text';
      } else textRun();
      newline = false;
    }
  }

  if (!markup) code(false);
  else {
    while (i < source.length) {
      if (source.startsWith('<!--', i)) {
        const end = source.indexOf('-->', i + 4);
        if (end < 0) fail('open comment');
        add({ t: 'com', v: source.slice(i, end + 3) }); i = end + 3;
      } else if (source.startsWith('<!', i) || source.startsWith('<?', i)) {
        const m = match(/<[!?][^>]*>/y);
        if (!m) fail('open declaration');
        add({ t: 'decl', v: m[0] });
      } else if (source.startsWith('</', i)) closeTag();
      else if (source[i] === '<' && /[A-Za-z]/.test(source[i + 1] || '')) element();
      else if (source[i] === '{') braces();
      else textRun();
    }
  }

  // Strings held by a text or class key of an object, such as { label: "Save" }.
  for (let k = 3; k < tokens.length - 1; k++) {
    const t = tokens[k];
    if (t.t !== 'str' || t.safe || tokens[k - 1].v !== ':' || !/^[{,]$/.test(tokens[k - 3].v) || !/^[,}]$/.test(tokens[k + 1].v)) continue;
    const key = tokens[k - 2].v;
    if (/^(label|title|heading|subtitle|description|placeholder|caption|helperText|tooltip|alt)$/.test(key)) t.safe = 'text';
    else if (key === 'className') t.safe = 'class';
  }
  return tokens;
}

function compareTokens(before, after, mode, reasons) {
  const a = lex(before, mode), b = lex(after, mode);
  const same = (x, y) => x && y && x.t === y.t && x.v === y.v && x.nl === y.nl && x.q === y.q;
  if (a.length !== b.length) {
    let k = 0;
    while (same(a[k], b[k])) k++;
    reasons.push('the structure or code changes near line ' + (b[k] || a[k] || { line: 1 }).line);
    return;
  }
  for (let k = 0; k < a.length; k++) {
    const x = a[k], y = b[k];
    if (same(x, y)) continue;
    const where = ' (line ' + y.line + ')';
    if (x.t !== y.t || x.nl !== y.nl || x.q !== y.q || !x.safe || x.safe !== y.safe || x.name !== y.name) {
      reasons.push('a change that is not text, class or style: "' + String(x.v).slice(0, 40) + '" to "' + String(y.v).slice(0, 40) + '"' + where);
      return;
    }
    let bad = '';
    if (y.safe === 'text') bad = badText(y.v);
    else if (y.safe === 'class') bad = badClasses(x.v, y.v);
    else if (y.safe === 'draw') bad = /^[\w\s#.,()%-]*$/.test(y.v) && !/url|transparent|^\s*(none)?\s*$|#([0-9a-f]{3}0|[0-9a-f]{6}00)\s*$|(rgb|hsl)a?\(([^,)]*,){3}\s*0*(\.0+)?%?\s*\)/i.test(y.v) ? '' : 'a drawing value that hides or loads something';
    else if (y.safe === 'css') compareCss(x.v, y.v, true, reasons);
    else if (y.safe === 'style') compareCss(x.v, y.v, false, reasons);
    else if (y.safe === 'styleobj') {
      for (const d of changedItems(x.decls, y.decls)) bad = bad || badDeclaration(d);
    }
    if (bad) reasons.push(bad + where);
    if (reasons.length) return;
  }
}

const clean = text => text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');

function checkSvg(text, reasons) {
  if (text.includes('\0') || text.includes('�') || /<\?xml-stylesheet|<\s*([\w-]+:)?(script|foreignObject|iframe|animate|set|handler|a)\b|<!ENTITY|<!DOCTYPE|[\s/"']on\w+\s*=|(?<![\w-])(xlink:)?href\s*=\s*["'](?!#)|@import|url\(\s*["']?(?!#)|&#|javascript:|\\|image-set|\bsrc\s*[=(]/i.test(text)) reasons.push('the SVG holds script, links or outside references');
}

function checkContent(path, before, after) {
  const ext = extname(path).toLowerCase();
  const reasons = [];
  const a = clean(before), b = clean(after);
  if (a === b) return reasons;
  if (/[\u2028\u2029\u202a-\u202e\u2066-\u2069]/.test(b)) return ['hidden line or direction control characters'];
  if (/['"]use server['"]/.test(b)) return ['a server action file'];
  try {
    if (CSS_EXT.has(ext)) compareCss(a, b, ext !== '.css', reasons);
    else if (MARKUP_EXT.has(ext)) compareTokens(a, b, 'markup', reasons);
    else compareTokens(a, b, ext === '.ts' ? 'ts' : 'jsx', reasons);
  } catch (error) {
    reasons.push('cannot classify the change: ' + error.message);
  }
  return reasons;
}

// ---- git, config and run ----

const usage = message => { console.error('speedcheck: ' + message + '\nusage: node speedcheck.mjs <repo> --base <ref> [--files a,b]'); process.exit(2); };
const args = process.argv.slice(2);
let repo = '', base = '', expected = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base') base = args[++i] || '';
  else if (args[i] === '--files') expected = (args[++i] || '').split(',').map(f => f.trim().replace(/\\/g, '/').replace(/^\.\//, '')).filter(Boolean);
  else if (!repo && !args[i].startsWith('-')) repo = args[i];
  else usage('unknown argument ' + args[i]);
}
if (!repo || !base || base.startsWith('-')) usage('give the repository and --base <ref>');

let root = resolve(repo);
const git = list => execFileSync('git', ['-C', root, ...list], { maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const gitText = list => git(list).toString('utf8').trim();
let start;
try {
  root = gitText(['rev-parse', '--show-toplevel']);
  start = gitText(['merge-base', base, 'HEAD']);
} catch { usage('not a git repository, or unknown base ' + base); }

function projectFile(name) {
  const local = join(root, '.claude', 'team-skill', name);
  if (existsSync(local)) return local;
  const main = join(dirname(gitText(['rev-parse', '--path-format=absolute', '--git-common-dir'])), '.claude', 'team-skill', name);
  return existsSync(main) ? main : '';
}

const configPath = projectFile('config.yml') || join(dirname(fileURLToPath(import.meta.url)), '..', 'config.yml');
const config = existsSync(configPath) ? clean(readFileSync(configPath, 'utf8')) : '';
const speed = config.match(/^speed:[^\n]*\n((?:(?:[ \t#][^\n]*)?\n?)*)/m)?.[1] || '';
const tiny = speed.match(/^([ \t]+)tiny:([^\n]*(?:\n\1[ \t]+[^\n]*)*)/m)?.[2] || '';
const limit = (key, fallback) => Number(tiny.match(new RegExp(key + ':\\s*(\\d+)'))?.[1] ?? fallback);
const maxFiles = limit('maxFiles', 3), maxLines = limit('maxChangedLines', 40);

const unquote = s => s.trim().replace(/^["']|["']$/g, '');
const inline = config.match(/^riskyPaths:[ \t]*\[(.*)\]/m)?.[1];
const block = config.match(/^riskyPaths:[ \t]*(?:#[^\n]*)?\n((?:[ \t]*-[^\n]*\n?)+)/m)?.[1];
const riskyPaths = inline !== undefined ? inline.split(',').map(unquote) : (block || '').split('\n').map(l => unquote(l.replace(/^\s*-/, '').replace(/\s#.*$/, '')));
const projectPath = projectFile('project.md');
if (projectPath) {
  const section = clean(readFileSync(projectPath, 'utf8')).match(/^## Critical path\n([\s\S]*?)(?=^## |(?![\s\S]))/m)?.[1] || '';
  for (const m of section.matchAll(/`([^`\n ]*[/.][^`\n ]*)`/g)) riskyPaths.push(m[1]);
}
const risky = riskyPaths.map(p => p.replace(/\\/g, '/').replace(/^\.?\/|\/?\**$/g, '').toLowerCase()).filter(Boolean);

function riskReason(path) {
  const lower = path.toLowerCase();
  const listed = risky.find(p => ('/' + lower + '/').includes('/' + p + '/') || (p.includes('*') && new RegExp(p.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*')).test(lower)));
  if (listed) return 'a risky path of this project (' + listed + ')';
  const words = path.replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().split(/[^a-z0-9]+/);
  const joined = path.toLowerCase().split(/[^a-z0-9]+/);
  const hit = [...words, ...joined].find(w => RISKY_WORDS.has(w));
  return hit ? 'a server, data, sign-in or money path ("' + hit + '")' : '';
}

const reasons = [];
const say = (path, why) => { const line = path + ': ' + why; if (!reasons.includes(line)) reasons.push(line); };

// The three states a pull request or a commit could take: HEAD, the index and the working tree.
const states = [
  { name: 'committed', diff: [start, 'HEAD'], read: p => git(['cat-file', 'blob', 'HEAD:' + p]) },
  { name: 'staged', diff: ['--cached', start], read: p => git(['cat-file', 'blob', ':0:' + p]) },
  { name: 'working tree', diff: [start], read: p => readFileSync(join(root, p)) },
];

const changed = new Set();
let lines = 0;
try {
  const untracked = git(['ls-files', '--others', '--exclude-standard', '-z']).toString('utf8').split('\0').filter(p => p && !p.startsWith('.claude/team-skill/'));
  for (const state of states) {
    const raw = git(['diff', '--raw', '-z', '--no-renames', '--no-ext-diff', '--ignore-submodules=none', '--abbrev=40', ...state.diff]).toString('utf8').split('\0');
    for (let i = 0; i + 1 < raw.length; i += 2) {
      const [oldMode, newMode, , , status] = raw[i].slice(1).split(' ');
      const path = raw[i + 1];
      changed.add(path);
      const asset = ASSET_EXT.has(extname(path).toLowerCase());
      if (status === 'D') say(path, 'a file is deleted or renamed');
      else if (status === 'U') say(path, 'an unresolved conflict');
      else if (!/^100(644|755)$/.test(newMode) && !(newMode === '000000' && state.name === 'working tree')) say(path, 'a link, submodule or unusual file mode');
      else if (status === 'A' && !asset) say(path, 'a new file that is not an image or font');
      else if (status !== 'A' && oldMode !== newMode && newMode !== '000000') say(path, 'the file mode changes');
      else check(path, state, status === 'A');
    }
    let count = 0;
    for (const row of git(['diff', '--numstat', '-z', '--no-renames', '--no-ext-diff', '--no-textconv', ...state.diff]).toString('utf8').split('\0')) {
      const [added, removed, file] = row.split('\t');
      if (added === '-' && !ASSET_EXT.has(extname(file).toLowerCase())) say(file, 'a binary change in a text file');
      count += (Number(added) || 0) + (Number(removed) || 0);
    }
    lines = Math.max(lines, count);
  }
  let untrackedLines = 0;
  for (const path of untracked) {
    changed.add(path);
    if (!lstatSync(join(root, path)).isFile()) say(path, 'a link or folder that is not a plain file');
    else if (!ASSET_EXT.has(extname(path).toLowerCase())) say(path, 'a new file that is not an image or font');
    else {
      check(path, states[2], true);
      if (extname(path).toLowerCase() === '.svg') untrackedLines += clean(readFileSync(join(root, path), 'utf8')).split('\n').length;
    }
  }
  lines += untrackedLines;
} catch (error) {
  reasons.push('the diff could not be read: ' + String(error.message).split('\n')[0]);
}

function check(path, state, isNew) {
  const ext = extname(path).toLowerCase();
  const name = path.split('/').pop();
  if (MANIFEST.test(name)) return say(path, 'a package manifest or lockfile');
  const risk = riskReason(path);
  if (risk) return say(path, risk);
  if (/(^|\/)(\.[^/]+|node_modules|scripts|tests?|__tests__)\//i.test(path) || /\.(config|test|spec|server)\.[a-z]+$/i.test(name) || name.startsWith('+server') || /^(route|middleware)\.[jt]sx?$/.test(name)) return say(path, 'tooling, test or server code');
  if (ASSET_EXT.has(ext)) {
    if (ext === '.svg') { const found = []; checkSvg(state.read(path).toString('utf8'), found); found.forEach(r => say(path, r)); }
    return;
  }
  if (!CSS_EXT.has(ext) && !MARKUP_EXT.has(ext) && !SCRIPT_EXT.has(ext)) return say(path, 'a file type this check cannot classify');
  if (isNew) return say(path, 'a new file that is not an image or font');
  const before = git(['cat-file', 'blob', start + ':' + path]).toString('utf8');
  checkContent(path, before, state.read(path).toString('utf8')).forEach(r => say(path, r));
}

if (!changed.size) reasons.push('nothing changed since ' + base);
if (changed.size > maxFiles) reasons.push(changed.size + ' files changed, the limit is ' + maxFiles);
if (lines > maxLines) reasons.push(lines + ' lines changed, the limit is ' + maxLines);
if (expected) for (const path of changed) if (!expected.includes(path)) say(path, 'changed but not in --files');

if (reasons.length) {
  console.log('speedcheck: NOT eligible for tiny');
  for (const reason of reasons) console.log('  ' + reason);
  process.exit(3);
}
console.log('speedcheck: eligible for tiny. ' + changed.size + ' file(s), ' + lines + ' changed line(s): ' + [...changed].join(', '));
