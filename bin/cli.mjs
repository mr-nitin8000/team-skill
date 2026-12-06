#!/usr/bin/env node
// team-skill installer. No dependencies. Node 18 or newer.
//
//   npx team-skill              install for every project on this machine
//   npx team-skill --project    install into ./.claude/skills of this project only
//   npx team-skill update       replace an installed copy with this version
//   npx team-skill uninstall    remove the installed copy
//   npx team-skill where        print where it is installed

import { cpSync, existsSync, rmSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';

const SOURCE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PARTS = ['SKILL.md', 'config.yml', 'CREDITS.md', 'jobs', 'roles', 'rules', 'templates', 'scripts'];
const VERSION = JSON.parse(readFileSync(join(SOURCE, 'package.json'), 'utf8')).version;

const args = process.argv.slice(2);
const command = args.find(a => !a.startsWith('-')) || 'install';
const isProject = args.includes('--project');
const target = isProject
  ? join(process.cwd(), '.claude', 'skills', 'team-skill')
  : join(homedir(), '.claude', 'skills', 'team-skill');

function copy() {
  mkdirSync(target, { recursive: true });
  for (const part of PARTS) cpSync(join(SOURCE, part), join(target, part), { recursive: true });
}

function done(verb) {
  console.log(`team-skill ${VERSION} ${verb} in ${target}`);
  console.log('');
  console.log('Next: open Claude Code in your project and type');
  console.log('  /team-skill add PDF export to invoices');
  console.log('');
  console.log('The first run reads your project and writes its settings to .claude/team-skill/.');
}

switch (command) {
  case 'install':
    if (existsSync(join(target, 'SKILL.md'))) {
      console.log(`team-skill is already installed in ${target}`);
      console.log('Run "npx team-skill update" to replace it with this version.');
      process.exit(0);
    }
    copy();
    done('installed');
    break;
  case 'update':
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
    copy();
    done('updated');
    break;
  case 'uninstall':
    if (!existsSync(join(target, 'SKILL.md'))) {
      console.log(`Nothing to remove. team-skill is not installed in ${target}`);
      process.exit(0);
    }
    rmSync(target, { recursive: true, force: true });
    console.log(`Removed ${target}`);
    console.log('Project settings in .claude/team-skill/ of your projects were left as they are.');
    break;
  case 'where':
    console.log(existsSync(join(target, 'SKILL.md')) ? target : `Not installed in ${target}`);
    break;
  default:
    console.log('Usage: npx team-skill [install | update | uninstall | where] [--project]');
    process.exit(1);
}
