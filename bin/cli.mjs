#!/usr/bin/env node
// team-skill installer. No dependencies. Node 18 or newer.
//
//   npx team-skill                       install for Claude Code, for every project on this machine
//   npx team-skill --agent cursor        install for another agent (see "npx team-skill agents")
//   npx team-skill --agent cursor,codex  several agents at once
//   npx team-skill --agent all           every agent in the list
//   npx team-skill --project             install into this project only, not for the whole machine
//   npx team-skill update                replace an installed copy with this version
//   npx team-skill uninstall             remove the installed copy
//   npx team-skill where                 print where it is installed
//   npx team-skill agents                list the agents and their folders
//
// For Claude Code, install and update also write lean subagent definitions (team-skill-*.md) to
// ~/.claude/agents, or .claude/agents with --project. A file without the team-skill marker is never
// overwritten or removed. --omit-claude-md adds "omitClaudeMd: true" to them (opt-in, Claude Code
// 2.1.271 or newer): the agents then do not read your CLAUDE.md files, including any rules in them.

import { cpSync, existsSync, rmSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const SOURCE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PARTS = ['SKILL.md', 'config.yml', 'CREDITS.md', 'jobs', 'roles', 'rules', 'templates', 'scripts'];
const VERSION = JSON.parse(readFileSync(join(SOURCE, 'package.json'), 'utf8')).version;

// Skill folders each agent reads, from its own documentation.
// global: under the home folder. project: under the project root.
const AGENTS = {
  'claude-code': { name: 'Claude Code', global: '.claude/skills', project: '.claude/skills' },
  cursor: { name: 'Cursor', global: '.cursor/skills', project: '.cursor/skills' },
  antigravity: { name: 'Google Antigravity', global: '.gemini/config/skills', project: '.agents/skills' },
  codex: { name: 'OpenAI Codex', global: '.agents/skills', project: '.agents/skills' },
  'gemini-cli': { name: 'Gemini CLI', global: '.gemini/skills', project: '.gemini/skills' },
  copilot: { name: 'GitHub Copilot', global: '.copilot/skills', project: '.github/skills' },
  windsurf: { name: 'Windsurf', global: '.agents/skills', project: '.agents/skills' },
  cline: { name: 'Cline', global: '.cline/skills', project: '.cline/skills' },
  opencode: { name: 'OpenCode', global: '.config/opencode/skills', project: '.opencode/skills' },
  kiro: { name: 'Kiro', global: '.kiro/skills', project: '.kiro/skills' },
  roo: { name: 'Roo Code', global: '.roo/skills', project: '.roo/skills' },
  amp: { name: 'Amp', global: '.agents/skills', project: '.agents/skills' },
  goose: { name: 'Goose', global: '.agents/skills', project: '.agents/skills' },
  universal: { name: 'Other agents', global: '.agents/skills', project: '.agents/skills' },
};
const ALIASES = { claude: 'claude-code', gemini: 'gemini-cli', 'github-copilot': 'copilot', vscode: 'copilot', 'kiro-cli': 'kiro', 'roo-code': 'roo', agents: 'universal', devin: 'windsurf' };

const args = process.argv.slice(2);
const command = args.find((a, i) => !a.startsWith('-') && args[i - 1] !== '--agent' && args[i - 1] !== '-a') || 'install';
const isProject = args.includes('--project');

function readAgents() {
  const at = args.findIndex(a => a === '--agent' || a === '-a');
  const inline = args.find(a => a.startsWith('--agent='));
  const value = inline ? inline.slice(8) : at >= 0 ? args[at + 1] : 'claude-code';
  if (!value) fail('Give an agent after --agent. Run "npx team-skill agents" to see the list.');
  if (value === 'all') return Object.keys(AGENTS);
  return value.split(',').map(v => v.trim().toLowerCase()).filter(Boolean).map(v => {
    const id = ALIASES[v] || v;
    if (!AGENTS[id]) fail(`Unknown agent "${v}". Run "npx team-skill agents" to see the list.`);
    return id;
  });
}

function fail(message) {
  console.log(message);
  process.exit(1);
}

function targetFor(id) {
  const base = isProject ? process.cwd() : homedir();
  return join(base, AGENTS[id][isProject ? 'project' : 'global'], 'team-skill');
}

// Several agents can share one folder. Each folder is handled once.
function targets() {
  const byFolder = new Map();
  for (const id of readAgents()) {
    const folder = targetFor(id);
    if (!byFolder.has(folder)) byFolder.set(folder, []);
    byFolder.get(folder).push(AGENTS[id].name);
  }
  return byFolder;
}

const AGENT_MARKER = '<!-- team-skill-agent';
const AGENT_FILE = /^team-skill-[a-z-]+\.md$/;
const ours = path => readFileSync(path, 'utf8').includes(AGENT_MARKER);
const agentsFolder = () => join(isProject ? process.cwd() : homedir(), '.claude', 'agents');

// Removes the definitions we wrote that are not in "keep". Anything without the marker stays.
function removeAgents(keep = []) {
  const folder = agentsFolder();
  if (!existsSync(folder)) return 0;
  let removed = 0;
  for (const name of readdirSync(folder)) {
    if (!AGENT_FILE.test(name) || keep.includes(name) || !ours(join(folder, name))) continue;
    rmSync(join(folder, name));
    removed++;
  }
  return removed;
}

function installAgents() {
  const folder = agentsFolder();
  const shipped = readdirSync(join(SOURCE, 'agents')).filter(name => AGENT_FILE.test(name));
  mkdirSync(folder, { recursive: true });
  let written = 0;
  for (const name of shipped) {
    const target = join(folder, name);
    if (existsSync(target) && !ours(target)) {
      console.log(`Kept your own ${target}. It has no team-skill marker.`);
      continue;
    }
    let text = readFileSync(join(SOURCE, 'agents', name), 'utf8');
    if (args.includes('--omit-claude-md')) text = text.replace(/^(tools:.*?)(\r?\n)/m, '$1$2omitClaudeMd: true$2');
    writeFileSync(target, text);
    written++;
  }
  removeAgents(shipped);
  console.log(`${written} lean agent definition(s) written to ${folder}`);
  if (args.includes('--omit-claude-md')) console.log('omitClaudeMd is on. These agents will not read your CLAUDE.md files, including security rules in them.');
}

function copy(target) {
  mkdirSync(target, { recursive: true });
  for (const part of PARTS) cpSync(join(SOURCE, part), join(target, part), { recursive: true });
}

function nextStep() {
  console.log('');
  console.log('Next: open your agent in your project and ask for the skill, for example');
  console.log('  /team-skill add PDF export to invoices');
  console.log('');
  console.log('The first run reads your project and writes its settings to .claude/team-skill/.');
}

function listAgents() {
  console.log('Agent id        Agent                 Global folder (~)          Project folder');
  for (const [id, a] of Object.entries(AGENTS)) {
    console.log(`${id.padEnd(15)} ${a.name.slice(0, 21).padEnd(21)} ${a.global.padEnd(26)} ${a.project}`);
  }
  console.log('');
  console.log('Use several with commas, for example --agent cursor,codex. Use --agent all for every one.');
}

switch (command) {
  case 'install':
  case 'update': {
    let changed = false;
    for (const [target, names] of targets()) {
      const label = names.join(', ');
      if (command === 'install' && existsSync(join(target, 'SKILL.md'))) {
        console.log(`Already installed for ${label} in ${target}. Run "npx team-skill update" to replace it.`);
        continue;
      }
      if (command === 'update' && existsSync(target)) rmSync(target, { recursive: true, force: true });
      copy(target);
      changed = true;
      console.log(`team-skill ${VERSION} ${command === 'install' ? 'installed' : 'updated'} for ${label} in ${target}`);
    }
    if (changed && readAgents().includes('claude-code')) installAgents();
    if (changed) nextStep();
    break;
  }
  case 'uninstall':
    for (const [target, names] of targets()) {
      if (!existsSync(join(target, 'SKILL.md'))) {
        console.log(`Nothing to remove for ${names.join(', ')}. Not installed in ${target}`);
        continue;
      }
      rmSync(target, { recursive: true, force: true });
      console.log(`Removed ${target}`);
    }
    if (readAgents().includes('claude-code')) {
      const removed = removeAgents();
      if (removed) console.log(`Removed ${removed} agent definition(s) from ${agentsFolder()}`);
    }
    console.log('Project settings in .claude/team-skill/ of your projects were left as they are.');
    break;
  case 'where':
    for (const [target, names] of targets()) {
      console.log(`${names.join(', ')}: ${existsSync(join(target, 'SKILL.md')) ? target : 'not installed in ' + target}`);
    }
    break;
  case 'agents':
    listAgents();
    break;
  default:
    fail('Usage: npx team-skill [install | update | uninstall | where | agents] [--agent <id>[,<id>] | all] [--project] [--omit-claude-md]');
}
