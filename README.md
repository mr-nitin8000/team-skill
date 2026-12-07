<p align="center">
  <img src="brand/logo.svg" alt="team-skill logo" width="96" height="96">
</p>

<p align="center">
  <img src="assets/banner.svg" alt="team-skill: a whole dev team in one command" width="100%">
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/team-skill"><img alt="npm" src="https://img.shields.io/npm/v/team-skill?style=for-the-badge&labelColor=0F1117&color=E58A32"></a>
  <img alt="Claude Code skill" src="https://img.shields.io/badge/Claude%20Code-skill-E58A32?style=for-the-badge&labelColor=0F1117">
  <a href="#works-with-your-agent"><img alt="Works with Cursor, Codex, Antigravity and more" src="https://img.shields.io/badge/works%20with-Cursor%20%C2%B7%20Codex%20%C2%B7%20Antigravity%20%C2%B7%20%2B10-E58A32?style=for-the-badge&labelColor=0F1117"></a>
  <img alt="up to 13 agents" src="https://img.shields.io/badge/agents-up%20to%2013-FFB366?style=for-the-badge&labelColor=0F1117">
  <img alt="6 quality gates" src="https://img.shields.io/badge/quality%20gates-6-FFB366?style=for-the-badge&labelColor=0F1117">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-zero-FFFFFF?style=for-the-badge&labelColor=0F1117">
  <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-FFFFFF?style=for-the-badge&labelColor=0F1117">
  <img alt="Never merges" src="https://img.shields.io/badge/merges%20your%20code-never-FFFFFF?style=for-the-badge&labelColor=0F1117">
</p>

<h3 align="center">You say what to build. A team of agents designs it, builds it, attacks it, proves it and opens the pull request.<br>You stay the one who merges.</h3>

<p align="center">
  <a href="https://mr-nitin8000.github.io/team-skill/"><b>Website</b></a> ·
  <a href="#get-started-in-30-seconds">Get started</a> ·
  <a href="#works-with-your-agent">Other agents</a> ·
  <a href="#proof-not-promises">Benchmark</a> ·
  <a href="#how-the-loop-works">How it works</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#settings">Settings</a>
</p>

---

## Get started in 30 seconds

<p align="center">
  <img src="assets/terminal.svg" alt="A terminal: install once for every agent, then type /team-skill add PDF export to invoices and watch it run to a pull request" width="100%">
</p>

**1. Install once.** Pick one. Each works for every project on your machine. Using Cursor, Codex, Antigravity, Gemini CLI, Copilot or another agent? See [Works with your agent](#works-with-your-agent).

As a Claude Code plugin, inside Claude Code:

```
/plugin install team-skill --marketplace mr-nitin8000/team-skill
```

With npm, in any terminal:

```bash
npx team-skill
```

Or install the `team-skill` command globally, then run it:

```bash
npm install -g team-skill
team-skill
```

| Command | What it does |
|---|---|
| `team-skill` | Installs the skill for every project on this machine |
| `team-skill --project` | Installs it only in the current project |
| `team-skill --agent cursor` | Installs it for another agent. Several: `--agent cursor,codex`. Every one: `--agent all` |
| `team-skill agents` | Lists the agents and the folders they read |
| `team-skill update` | Replaces the installed skill with this version |
| `team-skill where` | Shows where the skill is installed |
| `team-skill uninstall` | Removes the installed skill |

<details>
<summary>Older Claude Code, the terminal, or plain git</summary>

```
/plugin marketplace add mr-nitin8000/team-skill
/plugin install team-skill@team-skill
```

```bash
# terminal
claude plugin marketplace add mr-nitin8000/team-skill
claude plugin install team-skill@team-skill
```

```bash
# plain git, macOS and Linux
git clone -b team-skill https://github.com/mr-nitin8000/team-skill ~/.claude/skills/team-skill
```

```powershell
# plain git, Windows PowerShell
git clone -b team-skill https://github.com/mr-nitin8000/team-skill "$HOME\.claude\skills\team-skill"
```

</details>

**2. Open Claude Code in your project and say what to build.**

```
/team-skill add PDF export to invoices
```

That is all. No forms, no config, no design file needed. Installed as a plugin, Claude Code may list the command as `/team-skill:team-skill`. It is the same skill.

> [!TIP]
> **What happens on the first run.** The skill reads your project, finds the stack, the commands and the risky folders, and writes its settings to `.claude/team-skill/` in your repository. You can edit them later, but you never have to. If there is no `development` branch, it creates one locally.

To update: `/plugin update team-skill`, `npx team-skill@latest update`, `npm update -g team-skill && team-skill update` for a global install, or `git pull` inside `~/.claude/skills/team-skill` for a git install.

---

## Works with your agent

team-skill is a standard [Agent Skill](https://agentskills.io): one `SKILL.md` and plain Markdown files. Any coding agent that loads skills can run it. Install it for yours with one command.

<p align="center">
  <img src="assets/works-with.svg" alt="team-skill works with Claude Code, Cursor, Antigravity, OpenAI Codex, Gemini CLI, GitHub Copilot, OpenCode, Kiro, Amp and Goose with parallel agents, and with Windsurf, Cline and Roo Code one role at a time, plus any agent that reads .agents/skills" width="100%">
</p>

```bash
npx team-skill                          # Claude Code
npx team-skill --agent cursor           # Cursor
npx team-skill --agent antigravity      # Google Antigravity
npx team-skill --agent codex            # OpenAI Codex
npx team-skill --agent gemini-cli       # Gemini CLI
npx team-skill --agent copilot          # GitHub Copilot, VS Code and CLI
npx team-skill --agent opencode         # OpenCode
npx team-skill --agent kiro             # Kiro
npx team-skill --agent amp              # Amp
npx team-skill --agent goose            # Goose
npx team-skill --agent windsurf         # Windsurf
npx team-skill --agent cline            # Cline
npx team-skill --agent roo              # Roo Code
npx team-skill --agent universal        # any other agent that reads .agents/skills
```

Use several at once with `--agent cursor,codex,gemini-cli`, or `--agent all` for every agent above. Add `--project` to install into the current repository only, so your whole team gets it from git.

Prefer the open skills installer? It knows about 70 agents and asks which ones you use:

```bash
npx skills add mr-nitin8000/team-skill
```

Then ask your agent for the skill in plain words, for example *"use team-skill to add PDF export to invoices"*. Where the agent supports slash commands, `/team-skill add PDF export to invoices` works too.

> [!NOTE]
> **Where it runs best.** The loop sends work to separate agents and runs the verifiers side by side. Agents marked "parallel agents" can do that. On the ones marked "one role at a time" the skill plays each role in turn, starting every role fresh so a checker never sees the builder's notes. The gates are the same, it just takes longer. Model names in the settings (`haiku`, `sonnet`, `opus`) map to your agent's small, balanced and strongest model. The benchmark below was run on Claude Code.

---

## Why team-skill

One agent writing code and then telling you it works is a single point of failure. team-skill splits the job the way a good team does. The people who build never grade their own work.

<p align="center">
  <img src="assets/agents.svg" alt="Cute robot agents passing messages: spec, approval, build, a security finding, the fix, QA proof, the pull request, and you merge" width="100%">
</p>

- **Builders and checkers are different agents.** A Backend Dev and a Frontend Dev write the code, test first. A Code Reviewer, a Security Researcher, a QA Engineer and a Design QA check it, with no access to the builders' notes.
- **Security that attacks, not only reads.** The Security Researcher writes a threat model, then writes tests that try to break in. In our benchmark it found an auth bypass hidden in the starter code in every run. A plain prompt missed it every time.
- **Evidence, not claims.** "Done" means a check ran in this session and passed. Every gate writes the command and its output. The Tech Lead re-runs everything on the rebased branch before opening the pull request.
- **A test suite that stays.** Each feature leaves around a hundred tests in your repository: API, security and browser tests that keep catching regressions long after the feature ships.
- **A live tracker for every feature.** An HTML page from the first minute, updated after every commit. Current step, gates, findings, tests, time per step and the full work log. Anyone on the team can open it.
- **You keep control.** Plans that touch login, money, your critical path or core tables wait for your approval. The loop stops after three fix rounds and asks. It opens pull requests and never merges them.
- **Just say what you want.** One sentence is enough. The skill names the feature, decides whether it needs screens, and picks the route. It never asks for flags.
- **No design? It designs.** Give a design link and the Design Reader follows it. Give none and the Designer agent designs every screen and state in your app's own style, as clickable mockups in light and dark.
- **Sets itself up.** The first run reads your code and writes the project settings for you. One install serves every project on your machine.

<p align="center">
  <img src="assets/designer.svg" alt="You type one sentence. The Designer writes a five line direction and draws mockups in light and dark with every state" width="100%">
</p>

<p align="center">
  <img src="assets/team.svg" alt="The team: think, build and check groups, with a wall between builders and checkers" width="100%">
</p>

---

## Proof, not promises

We built the same three backend features twice: once with a normal prompt, once with team-skill. Then we scored both with hidden tests that none of the agents ever saw.

<p align="center">
  <img src="assets/benchmark.svg" alt="Benchmark chart: hidden tests, tests left in the repo, auth bypass caught and tokens, for normal prompting, team-skill lite and team-skill full" width="100%">
</p>

| | Normal prompt | team-skill lite | team-skill full |
|---|:---:|:---:|:---:|
| Hidden tests passed | **80 / 80** | **26 / 26** | **80 / 80** |
| Tests left in the repo, per feature | ~12 | ~110 | ~95 to 185 |
| Hidden auth bypass in the starter code | missed, 0 of 3 | found and reported | **found and fixed, 3 of 3** |
| Extra hardening found | none | body size cap, `nosniff`, rate limit | body size cap, clock check |
| Threat model, audit report, tracker, PR text | no | yes | yes |
| Agents per feature | 1 | 5 | 12 to 20 |
| Tokens per feature | ~64k | ~630k | ~1.3M to 2.4M |
| Time per feature | ~2 min | ~18 min | ~30 min or more |

<p align="center">
  <img src="assets/bug.svg" alt="The same request with the token constructor: 201 Created on the plain prompt build, 401 Unauthenticated on the team-skill build" width="100%">
</p>

The starter code looked up tokens with `USERS[token]`, so `constructor` or `toString` matched a built-in object property and counted as signed in. Nothing in the feature request mentioned it. The Security Researcher found it by attacking the code, wrote a failing test, and the fix landed with that test as proof.

> [!NOTE]
> **How to read these numbers.** Three features, one run each, plus one lite run on the subscriptions feature. All were backend APIs with clear written specs and no screens. A plain prompt is already good at that kind of work, and it scored full marks too. The prompt runs also had a security checklist in the user's global settings. Where team-skill pulls ahead is everything around the code: the bugs nobody asked about, the tests that stay, and the paper trail. Screens, design checks and larger features were not part of this benchmark.

---

> [!NOTE]
> **Token use since this benchmark.** Since then, version 1.3.2 cut token use. One full run on a small UI feature used about 1.09 million tokens (13 agents, orchestrator not counted). It is a different feature from the benchmark, so it is not a like-for-like comparison.

---

## The orchestrator picks the route

The goal is a correct feature first, then a cheap one, then a fast one. For every agent the orchestrator decides to run it, merge its job into another, do it by script or skip it. It writes each choice and its reason to the feature's `docs/route.md`.

It cannot skip below the floor. `scripts/routecheck.mjs` reads the real diff:

| What changed | What has to run |
|---|---|
| Anything | Build, lint and unit checks, then a Tech Lead audit |
| Code | QA |
| Input, network, storage, server code or a dependency | Security |
| A new UI file or a large screen change | Design QA |
| 150 or more lines of code | Code review |
| Login, money, schema or another risky path | The full loop and your approval of the plan |

A skipped check is shown as skipped, never as passed, and the pull request lists it. The script judges by file names and patterns, so it cannot catch every risk. Read the pull request of anything that matters. Set `orchestrator.route: fixed` to turn the route off. The token saving has not been measured yet.

## Several features at once

```
/team-skill batch "CSV export for invoices", "dark mode toggle", "rate limit on search"
```

A list file works too. Features that share no file, schema or component build side by side, three at a time by default. Each has its own branch, worktree, tracker and pull request. A feature that depends on another waits until you merge the first. One stuck feature does not stop the rest. This saves waiting time, not tokens, and it reaches your usage limit sooner. Batch has not been run end to end yet.

## Four speeds, one command

The skill picks the speed for you. The Planner sizes every feature that is not tiny. Between the two below sits **lean**, for small screen changes with no API change and no risky area: no Designer and one combined checker. Its cost is not measured yet.

**Tiny** is for a colour, spacing, font, label, copy or icon change: no subagent, so no independent review, security or design QA agent, and the pull request says so. A script reads the real diff and sends anything else to a bigger speed (`--speed lean` or `full` forces that too). Its cost is not measured yet.

| | **Lite** | **Full** |
|---|---|---|
| When | No screens, and no risky area touched | Screens, login, money, critical path or core tables |
| Agents | Planner, Backend Dev, Security Researcher, QA Engineer, Tech Lead | All thirteen roles |
| Plan check | Done by the Tech Lead during the audit | Its own gate, before any code is written |
| Code review | Done by the Tech Lead during the audit | A separate Code Reviewer |
| Cost | About half of full | The most checking per line of code |

If a lite feature turns out to touch a risky area, it switches to full by itself and asks for your approval.

> [!TIP]
> Most of the cost of a feature is in planning and checking. Writing the code took only about 11 percent of the tokens in our runs. Lite mode trims the checking where the risk is low and keeps it where mistakes are expensive.

---

## More ways to start

```
/team-skill add PDF export to invoices                     one sentence is enough
/team-skill feature "Invoice PDF export" <design link>     follow your own design
/team-skill feature "Payment retry rules" --critical       mark a high-stakes feature yourself
/team-skill batch features.txt                             several features at once
/team-skill setup                                          read the project again after big changes
```

The skill prints the path of the feature's tracker page. Open it in a browser and watch the team work.

### What you need

| Need | Why |
|---|---|
| Claude Code, or [another agent that loads skills](#works-with-your-agent) | Runs the skill and its agents |
| Node.js 18 or newer | Runs the tracker and text check scripts |
| git, in a repository with one commit | Branches, worktrees, commits |
| GitHub CLI, optional | Opens the pull request. Without it the pull request text is saved to the feature's reports folder |

---

## How the loop works

<p align="center">
  <img src="assets/loop.svg" alt="The loop: intake, understand, plan, Gate A, build, verify, audit and a pull request, with a fix loop" width="100%">
</p>

| Step | Who works | What you get |
|---|---|---|
| 1 Intake | Orchestrator | Branch, worktree and tracker |
| 2 Understand | Design Reader with your link, or the Designer without one, and the Code Scout | A design spec, clickable mockups, and a map of the code to touch and reuse |
| 3 Plan | Planner, Security Researcher, QA Engineer, Tech Lead | A spec with testable criteria, a threat model and a test plan |
| 4 Build | Backend Dev, Frontend Dev | Code and unit tests, written test first |
| 5 Verify | Code Reviewer, Security Researcher, QA Engineer, Design QA | Four gates, each pass or fail, with proof |
| Fix loop | The builder who owns the code | Each finding fixed with a test. Three rounds at most |
| 6 Audit | Tech Lead | Every criterion proven on the rebased branch. Pull request opened |

An unslop pass after every step removes the usual tells of machine-made text, code and screens.

<p align="center">
  <img src="assets/gates.svg" alt="Four gates check the diff in parallel. A failing security gate sends its finding to the Fixer, runs again and passes. Then the audit and the pull request" width="100%">
</p>

> [!IMPORTANT]
> **Where the skill waits for you**
> - A plan that touches your critical path, login, money or core tables
> - Every pull request. It opens them and never merges
> - After three fix rounds with a gate still failing. It stops and shows you the options

---

## Commands

| Command | What it does |
|---|---|
| `/team-skill <what to build>` | Builds one feature, from intake to a pull request |
| `/team-skill feature "<title>" [design link]` | The same, with a title and an optional design link |
| `/team-skill batch <list or file>` | Builds several features, side by side where it is safe |
| `/team-skill setup` | Reads the project and writes its settings to `.claude/team-skill/` |
| `/team-skill resume <feature>` | Continues a stopped or interrupted feature |
| `/team-skill status` | Where every feature stands and what is waiting for you |
| `/team-skill tracker [feature]` | Opens the feature's HTML tracker, or the list of all features |
| `/team-skill test [feature]` | Runs the reusable tests in a visible browser and opens the report |
| `/team-skill release <version>` | Takes `development` to `staging`, then to `production` after your approval |
| `/team-skill hotfix "<name>"` | Fixes an urgent production problem through the same gates |
| `/team-skill <role> <feature> ...` | Runs one agent by hand, for example `qa-engineer` or `tech-lead` |

---

## The tracker

Every feature gets its own HTML page from step 1, updated after every commit.

| When | Where |
|---|---|
| Feature in progress | `.worktrees/<feature>/trackers/<feature>/index.html` |
| After the merge | `trackers/<feature>/index.html` |
| All features | `trackers/index.html`, rebuilt by `status` |

Test, security and audit reports sit in the `reports` folder beside each tracker.

---

## Settings

Settings live in your project at `.claude/team-skill/config.yml`, written on the first run from [config.yml](config.yml). Change a line to change how the loop behaves.

| Setting | Default | Meaning |
|---|---|---|
| `fixRounds` | 3 | Fix rounds before the loop stops and asks |
| `planApproval` | Tech Lead for routine, you for risky | Who approves a plan |
| `orchestrator.route` | `adaptive` | The orchestrator fits the agents to each feature. `fixed` runs every step of the speed |
| `batch.maxParallel` | 3 | Features that build at the same time |
| `riskyAreas` | critical path, login, money, core tables | What makes a plan risky and a feature full speed |
| `deployWindow` | any time | When critical-path releases may reach production |
| `models` | small model for search, middle for building, strongest for planning, security and audit | Model per role, to keep cost down |
| `smallModels` | middle model | Models for a lite feature |
| `scoutMinFiles` | 100 | Smaller repositories skip the Code Scout on backend features |
| `tests.viewports` | 390, 768, 1440 | Widths every screen is checked at |
| `writing.bannedNames` | empty | Names that must never appear in text |

---

## What the skill never does

- Merge into `development`, `staging` or `production`
- Deploy anything, touch production systems or call a real third-party system your project marks as off limits
- Skip a gate, lower a severity or keep going past the fix round limit
- Skip git hooks or force push
- Add an attribution line for an AI tool to commits or pull requests

---

## Folder layout

```
team-skill/
  SKILL.md        entry point. Routes each command to its job
  config.yml      the decisions that tune the loop
  jobs/           one file per command
  roles/          one file per agent
  rules/          core rules, standards, branching, security, testing, UI, writing, and the project template
  templates/      spec, design spec, threat model, audit, feature and stop reports
  scripts/        tracker.mjs and textcheck.mjs, plain Node, nothing to install
  assets/         the images in this README
```

The skill is general. Everything about one project lives in that project's `.claude/team-skill/` folder:

```
<your project>/.claude/team-skill/
  project.md      stack, commands, hard rules, critical path, sandbox. Written by setup
  config.yml      your settings. Written by setup
```

---

<p align="center">
  Created by <b>Mr. Nitin</b> · GitHub <a href="https://github.com/mr-nitin8000">@mr-nitin8000</a> · <a href="LICENSE">MIT licence</a> · see <a href="CREDITS.md">CREDITS.md</a>
</p>
