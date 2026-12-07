// Builds the GitHub Pages site into <repo>/docs from template.html.
// usage: node build.mjs <simple-icons/icons dir> <repo dir> [out dir]
// out dir defaults to <repo dir>/docs.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Settings. The only place these values are written.
export const SITE_URL = 'https://mr-nitin8000.github.io/team-skill/'; // ends with a slash
export const REPO_URL = 'https://github.com/mr-nitin8000/team-skill'; // no trailing slash
export const NPM_URL = 'https://www.npmjs.com/package/team-skill';
export const AUTHOR_NAME = 'Mr. Nitin';
export const AUTHOR_HANDLE = 'mr-nitin8000';
export const AUTHOR_URL = 'https://github.com/mr-nitin8000';

const HERE = dirname(fileURLToPath(import.meta.url));

const AGENTS = [
  { id: 'claude-code', name: 'Claude Code', short: 'Claude', icon: 'claudecode', parallel: true },
  { id: 'cursor', name: 'Cursor', icon: 'cursor', parallel: true },
  { id: 'antigravity', name: 'Antigravity', letters: 'AG', parallel: true },
  { id: 'codex', name: 'OpenAI Codex', short: 'Codex', letters: 'CX', parallel: true },
  { id: 'gemini-cli', name: 'Gemini CLI', short: 'Gemini', icon: 'googlegemini', parallel: true },
  { id: 'copilot', name: 'GitHub Copilot', short: 'Copilot', icon: 'githubcopilot', parallel: true },
  { id: 'opencode', name: 'OpenCode', icon: 'opencode', parallel: true },
  { id: 'kiro', name: 'Kiro', letters: 'KI', parallel: true },
  { id: 'amp', name: 'Amp', letters: 'AM', parallel: true },
  { id: 'goose', name: 'Goose', letters: 'GO', parallel: true },
  { id: 'windsurf', name: 'Windsurf', icon: 'windsurf', parallel: false },
  { id: 'cline', name: 'Cline', icon: 'cline', parallel: false },
  { id: 'roo', name: 'Roo Code', short: 'Roo', letters: 'RO', parallel: false },
];

const FAQ = [
  ['What is team-skill?', 'team-skill is a free, open source Agent Skill that turns your coding agent into a small development team. You describe a feature in one sentence. Separate agents design it, plan it, build it test first, review it, attack it, test it in a real browser and open a pull request. You review and merge.'],
  ['Which coding agents does it work with?', 'Claude Code, Cursor, OpenAI Codex, Google Antigravity, Gemini CLI, GitHub Copilot, Windsurf, Cline, OpenCode, Kiro, Roo Code, Amp, Goose and any agent that loads skills from .agents/skills. Install it with npx team-skill --agent followed by your agent, or --agent all.'],
  ['Does it merge or deploy my code?', 'No. It opens a pull request and stops. It never merges into your main branches, never deploys and never touches production. Plans that touch login, money, your critical path or core tables wait for your approval.'],
  ['How much does a feature cost in tokens?', 'In our benchmark a full run used about 1.3 to 2.4 million tokens per feature, against about 64 thousand for a plain prompt. The short loop for small backend changes used about 630 thousand. Since then, version 1.3.2 cut token use. One full run on a small UI feature used about 1.09 million tokens (13 agents, orchestrator not counted). It is a different feature from the benchmark, so it is not a like-for-like comparison. Most of the tokens go to checking, not to writing code.'],
  ['Does every feature run all 13 agents?', 'No. The orchestrator runs, merges or skips agents to fit the feature, and a script that reads the diff sets which checks must stay. Login, money and schema changes run the full loop. The token saving of this has not been measured yet. Set orchestrator.route to fixed to turn it off.'],
  ['Can it build several features at once?', 'Yes, with /team-skill batch. Features that do not depend on each other build side by side, each with its own branch, tracker and pull request. It saves waiting time, not tokens.'],
  ['Do I need a design file?', 'No. If you give a design link, the Design Reader follows it. If you do not, the Designer agent writes a short design direction from your product and draws every screen and state as HTML mockups in light and dark.'],
  ['Do I need to configure anything?', 'No. The first run reads your project, finds the stack, the commands and the risky folders, and writes its settings to .claude/team-skill/ in your repository. You can edit them later.'],
  ['Is it free?', 'Yes. team-skill is MIT licensed. You pay only for the model usage of the coding agent you already use.'],
];

// FAQ text and settings land in HTML text and attributes. Escape & < > " in full.
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON for inline script blocks: every < becomes the JSON escape (backslash, u003c) so text cannot close the block.
const ldJson = (v, space) => JSON.stringify(v, null, space).replace(/</g, '\\u003c');

function checkSettings() {
  const urls = { SITE_URL, REPO_URL, NPM_URL, AUTHOR_URL };
  for (const [name, value] of Object.entries(urls)) {
    if (!value.startsWith('https://')) throw new Error(name + ' must start with https://');
  }
}

function logoSymbols(icons) {
  return [...new Set(AGENTS.filter(a => a.icon).map(a => a.icon))].map(slug => {
    const d = readFileSync(join(icons, slug + '.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
    return `    <symbol id="l-${slug}" viewBox="0 0 24 24"><path fill="currentColor" d="${d}"/></symbol>`;
  }).join('\n');
}

function faqJsonLd() {
  return ldJson({
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  }, 2);
}

function appJsonLd(version) {
  return ldJson({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'team-skill',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Windows, macOS, Linux',
    url: SITE_URL,
    image: SITE_URL + 'og.png',
    downloadUrl: NPM_URL,
    codeRepository: REPO_URL,
    license: 'https://opensource.org/licenses/MIT',
    softwareVersion: version,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    author: { '@type': 'Person', name: AUTHOR_NAME, url: AUTHOR_URL },
  }, 2);
}

// lastmod is the author date of the last commit that touched site/. Authored dates survive a rebase.
function lastmodDate(repo) {
  try {
    const v = execFileSync('git', ['log', '-1', '--format=%as', '--', 'site'], { cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    if (/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)) return v;
    console.warn('warning: no usable git date for sitemap lastmod, using the build date');
  } catch {
    console.warn('warning: git failed for sitemap lastmod, using the build date');
  }
  return new Date().toISOString().slice(0, 10);
}

function renderIndex(version, icons) {
  const VALUES = {
    __LOGO_SYMBOLS__: logoSymbols(icons),
    __AGENTS_JSON__: ldJson(AGENTS.map(({ id, name, short, icon, letters, parallel }) => ({ id, name, short, icon, letters, parallel }))),
    __FAQ_HTML__: FAQ.map(([q, a]) => `    <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n'),
    __FAQ_JSONLD__: faqJsonLd(),
    __APP_JSONLD__: appJsonLd(version),
    __VERSION__: esc(version),
    __SITE_URL__: esc(SITE_URL),
    __REPO_URL__: esc(REPO_URL),
    __NPM_URL__: esc(NPM_URL),
    __AUTHOR_NAME__: esc(AUTHOR_NAME),
    __AUTHOR_HANDLE__: esc(AUTHOR_HANDLE),
    __AUTHOR_URL__: esc(AUTHOR_URL),
  };
  let html = readFileSync(join(HERE, 'template.html'), 'utf8');
  // Function replacers keep $&, $' and $$ in a value literal.
  for (const [name, value] of Object.entries(VALUES)) html = html.replaceAll(name, () => value);
  const left = html.match(/__[A-Z_]+__/);
  if (left) { console.error('placeholder left: ' + left[0]); process.exit(1); }
  return html;
}

function llmsText() {
  const agentList = [...AGENTS.filter(a => a.id !== 'claude-code').map(a => a.id), 'universal'].join(', ');
  const repoPath = REPO_URL.slice('https://github.com/'.length);
  const authorHost = AUTHOR_URL.slice('https://'.length);
  return `# team-skill

> A free, open source Agent Skill that runs a team of up to 13 AI agents per feature: design, plan, build test first, code review, security attack, real-browser tests, design QA, and a pull request the user merges. Works with Claude Code, Cursor, OpenAI Codex, Google Antigravity, Gemini CLI, GitHub Copilot, Windsurf, Cline, OpenCode, Kiro, Roo Code, Amp and Goose.

Install: \`npx team-skill\` for Claude Code, or \`npx team-skill --agent <id>\` (${agentList}), or \`npx team-skill --agent all\`. Also \`npx skills add ${repoPath}\`.
Use: \`/team-skill add PDF export to invoices\`, or ask the agent to use team-skill.

## Facts
- Never merges, never deploys. Opens a pull request and stops.
- Builders and checkers are separate agents. Checkers never read the builders' notes.
- Benchmark, 3 backend features with hidden tests: plain prompt and team-skill both passed 80/80. team-skill found a planted auth bypass in 3 of 3 runs, the plain prompt in 0 of 3. Cost about 1.3 to 2.4M tokens per feature against about 64k. Since then, version 1.3.2 cut token use. One full run on a small UI feature used about 1.09 million tokens (13 agents, orchestrator not counted). It is a different feature from the benchmark, so it is not a like-for-like comparison.
- No design file needed: a Designer agent makes HTML mockups in light and dark.
- MIT licence. Author: ${AUTHOR_NAME} (${authorHost}).

## Links
- [GitHub repository](${REPO_URL}): source, README, benchmark
- [npm package](${NPM_URL}): installer
- [SKILL.md](${REPO_URL}/blob/team-skill/SKILL.md): the skill entry point
`;
}

function buildSite() {
  checkSettings();
  const [ICONS, REPO, OUTARG] = process.argv.slice(2);
  const OUT = OUTARG || join(REPO, 'docs');
  const VERSION = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version;
  const html = renderIndex(VERSION, ICONS);
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, 'index.html'), html);

  copyFileSync(join(REPO, 'brand', 'logo.svg'), join(OUT, 'favicon.svg'));
  copyFileSync(join(REPO, 'brand', 'logo.svg'), join(OUT, 'logo.svg'));
  writeFileSync(join(OUT, '.nojekyll'), '');
  writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_URL}</loc><lastmod>${lastmodDate(REPO)}</lastmod></url>\n</urlset>\n`);
  writeFileSync(join(OUT, 'llms.txt'), llmsText());
  console.log('built', OUT, 'version', VERSION, 'bytes', html.length);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildSite();
