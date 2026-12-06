// Builds the GitHub Pages site into <repo>/docs from template.html.
// usage: node build.mjs <simple-icons/icons dir> <repo dir>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const [ICONS, REPO] = process.argv.slice(2);
const OUT = join(REPO, 'docs');
const URL = 'https://mr-nitin8000.github.io/team-skill/';
const VERSION = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).version;
mkdirSync(OUT, { recursive: true });

const AGENTS = [
  { id: 'claude-code', name: 'Claude Code', icon: 'claudecode', parallel: true },
  { id: 'cursor', name: 'Cursor', icon: 'cursor', parallel: true },
  { id: 'antigravity', name: 'Antigravity', letters: 'AG', parallel: true },
  { id: 'codex', name: 'OpenAI Codex', letters: 'CX', parallel: true },
  { id: 'gemini-cli', name: 'Gemini CLI', icon: 'googlegemini', parallel: true },
  { id: 'copilot', name: 'GitHub Copilot', icon: 'githubcopilot', parallel: true },
  { id: 'opencode', name: 'OpenCode', icon: 'opencode', parallel: true },
  { id: 'kiro', name: 'Kiro', letters: 'KI', parallel: true },
  { id: 'amp', name: 'Amp', letters: 'AM', parallel: true },
  { id: 'goose', name: 'Goose', letters: 'GO', parallel: true },
  { id: 'windsurf', name: 'Windsurf', icon: 'windsurf', parallel: false },
  { id: 'cline', name: 'Cline', icon: 'cline', parallel: false },
  { id: 'roo', name: 'Roo Code', letters: 'RO', parallel: false },
];

const symbols = [...new Set(AGENTS.filter(a => a.icon).map(a => a.icon))].map(slug => {
  const d = readFileSync(join(ICONS, slug + '.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
  return `    <symbol id="l-${slug}" viewBox="0 0 24 24"><path fill="currentColor" d="${d}"/></symbol>`;
}).join('\n');

const FAQ = [
  ['What is team-skill?', 'team-skill is a free, open source Agent Skill that turns your coding agent into a small development team. You describe a feature in one sentence. Separate agents design it, plan it, build it test first, review it, attack it, test it in a real browser and open a pull request. You review and merge.'],
  ['Which coding agents does it work with?', 'Claude Code, Cursor, OpenAI Codex, Google Antigravity, Gemini CLI, GitHub Copilot, Windsurf, Cline, OpenCode, Kiro, Roo Code, Amp, Goose and any agent that loads skills from .agents/skills. Install it with npx team-skill --agent followed by your agent, or --agent all.'],
  ['Does it merge or deploy my code?', 'No. It opens a pull request and stops. It never merges into your main branches, never deploys and never touches production. Plans that touch login, money, your critical path or core tables wait for your approval.'],
  ['How much does a feature cost in tokens?', 'In our benchmark a full run used about 1.3 to 2.4 million tokens per feature, against about 64 thousand for a plain prompt. The short loop for small backend changes used about 630 thousand. Most of the tokens go to checking, not to writing code.'],
  ['Do I need a design file?', 'No. If you give a design link, the Design Reader follows it. If you do not, the Designer agent writes a short design direction from your product and draws every screen and state as HTML mockups in light and dark.'],
  ['Do I need to configure anything?', 'No. The first run reads your project, finds the stack, the commands and the risky folders, and writes its settings to .claude/team-skill/ in your repository. You can edit them later.'],
  ['Is it free?', 'Yes. team-skill is MIT licensed. You pay only for the model usage of the coding agent you already use.'],
];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const faqHtml = FAQ.map(([q, a]) => `    <details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n');
const faqLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}, null, 2);

let html = readFileSync(join(HERE, 'template.html'), 'utf8')
  .replace('__LOGO_SYMBOLS__', symbols)
  .replace('__AGENTS_JSON__', JSON.stringify(AGENTS.map(({ id, name, icon, letters, parallel }) => ({ id, name, icon, letters, parallel }))))
  .replace('__FAQ_HTML__', faqHtml)
  .replace('__FAQ_JSONLD__', faqLd)
  .replace('__VERSION__', VERSION);
if (/__[A-Z_]+__/.test(html)) throw new Error('placeholder left: ' + html.match(/__[A-Z_]+__/)[0]);
writeFileSync(join(OUT, 'index.html'), html);

writeFileSync(join(OUT, 'favicon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="9" fill="#2563EB"/><circle cx="11" cy="12" r="3.2" fill="#fff"/><circle cx="21" cy="12" r="3.2" fill="#fff"/><circle cx="16" cy="21" r="3.2" fill="#93C5FD"/><path d="M11 12 L16 21 L21 12" stroke="#fff" stroke-width="1.6" fill="none"/></svg>\n`);
writeFileSync(join(OUT, '.nojekyll'), '');
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${URL}sitemap.xml\n`);
writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${URL}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>\n</urlset>\n`);
writeFileSync(join(OUT, 'llms.txt'), `# team-skill

> A free, open source Agent Skill that runs a team of 13 AI agents for every feature: design, plan, build test first, code review, security attack, real-browser tests, design QA, and a pull request the user merges. Works with Claude Code, Cursor, OpenAI Codex, Google Antigravity, Gemini CLI, GitHub Copilot, Windsurf, Cline, OpenCode, Kiro, Roo Code, Amp and Goose.

Install: \`npx team-skill\` for Claude Code, or \`npx team-skill --agent <id>\` (cursor, antigravity, codex, gemini-cli, copilot, windsurf, cline, opencode, kiro, roo, amp, goose, universal), or \`npx team-skill --agent all\`. Also \`npx skills add mr-nitin8000/team-skill\`.
Use: \`/team-skill add PDF export to invoices\`, or ask the agent to use team-skill.

## Facts
- Never merges, never deploys. Opens a pull request and stops.
- Builders and checkers are separate agents. Checkers never read the builders' notes.
- Benchmark, 3 backend features with hidden tests: plain prompt and team-skill both passed 80/80. team-skill found a planted auth bypass in 3 of 3 runs, the plain prompt in 0 of 3. Cost about 1.3 to 2.4M tokens per feature against about 64k.
- No design file needed: a Designer agent makes HTML mockups in light and dark.
- MIT licence. Author: Mr. Nitin (github.com/mr-nitin8000).

## Links
- [GitHub repository](https://github.com/mr-nitin8000/team-skill): source, README, benchmark
- [npm package](https://www.npmjs.com/package/team-skill): installer
- [SKILL.md](https://github.com/mr-nitin8000/team-skill/blob/team-skill/SKILL.md): the skill entry point
`);
console.log('built', OUT, 'version', VERSION, 'bytes', html.length);
