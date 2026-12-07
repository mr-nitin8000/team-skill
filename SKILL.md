---
name: team-skill
description: Runs an autonomous feature development loop with role-based subagents (tech lead, designer, planner, backend and frontend developers, code reviewer, security researcher, QA engineer, design QA), with quality gates, a fix loop, a live HTML tracker per feature and release branching. Use when the user runs /team-skill, or asks to build a feature, with or without a design link, build several features at once, resume a feature, see feature status, open a feature tracker, run the reusable tests, cut a release or start a hotfix.
argument-hint: "[what to build | feature|batch|setup|resume|status|tracker|test|release|hotfix|role-name] [arguments]"
metadata:
  author: Mr. Nitin
  github: https://github.com/mr-nitin8000
---

# team-skill

One skill that builds features through a team of agents. The user only says what to build. A Designer makes the screens when there is no design. Builders write the code. Separate verifiers review it, attack it, test it in a real browser and compare it with the design. A Tech Lead checks the plan, audits the evidence and opens the pull request. The user merges.

Arguments passed: `$ARGUMENTS`

If `$ARGUMENTS` above was not replaced with text, the arguments are whatever the user wrote after naming this skill.

Skill folder: `${CLAUDE_SKILL_DIR}`. Call it `SKILL_DIR`. Installed as a plugin, the same folder is `${CLAUDE_PLUGIN_ROOT}`. If neither placeholder was replaced with a real path, `SKILL_DIR` is the folder that holds this file. If you do not know where that is, look for `team-skill/SKILL.md` under these folders, in the project first and then in the user's home folder: `.claude/skills`, `.agents/skills`, `.cursor/skills`, `.gemini/skills`, `.gemini/config/skills`, `.github/skills`, `.copilot/skills`, `.cline/skills`, `.opencode/skills`, `.config/opencode/skills`, `.kiro/skills`, `.roo/skills`, `.windsurf/skills`, `.goose/skills`, then under `~/.claude/plugins`.

## Running outside Claude Code

The skill works in any agent that loads Agent Skills: Cursor, Antigravity, Codex, Gemini CLI, GitHub Copilot, Windsurf, Cline, OpenCode, Kiro, Roo Code, Amp, Goose and others. Where a file says something in Claude Code terms, read it this way:

- **Subagents.** Where a step says to dispatch a subagent, use the host's own subagent or task tool, and run in parallel what the step runs in parallel. If the host has no such tool, play each role yourself, one at a time. Start every role fresh from its role file and the dispatch brief, as if you knew nothing else. A verifier never reads the builder's notes, even when you played the builder.
- **Models.** In `CONFIG`, `haiku` means the host's small fast model, `sonnet` its balanced model, `opus` its strongest, and `inherit` the model you are running on. If the host cannot choose a model per agent, use the current one.
- **Paths.** Project files stay in `.claude/team-skill/` whatever the host, so every agent on the team reads the same settings.
- **Commands.** `/team-skill <text>` means the user asked for this skill with that text, however the host names skills.

## Lean agent definitions

The skill ships Claude Code subagent definitions named `team-skill-<role>`, each with a short `tools` list, so an agent does not carry tools it never uses. When your agent tool lists `team-skill-<role>` (a plugin install lists it as `team-skill:team-skill-<role>`), dispatch that role with it. Otherwise use the general agent with the same dispatch. Other hosts always use their general agent. Gates, models and role files are the same either way.

Use the general agent as well when the role must open a design link or use an MCP tool, such as a browser or design connector, because the lean definitions leave those out. `design-reader` has no lean definition for this reason. A lean agent that returns `BLOCKED` for a missing tool is dispatched again as a general agent. `mechanical` work uses `team-skill-mechanical`.

The definitions still load the user's and the project's `CLAUDE.md`, which may hold security rules. `npx team-skill update --omit-claude-md` is an opt-in that adds `omitClaudeMd: true` to the installed files (Claude Code 2.1.271 or newer). It saves context and those rules then do not reach the agents. A later `update` without the flag removes it.

## Project files

Each project keeps its own settings in `.claude/team-skill/` at the root of its repository. Call them `PROJECT_RULES` and `CONFIG`:

- `PROJECT_RULES` is `.claude/team-skill/project.md`. Wherever any file of this skill says `rules/project.md`, it means this file.
- `CONFIG` is `.claude/team-skill/config.yml`. Wherever any file of this skill says `config.yml`, it means this file.

`CACHE_DIR` is `.claude/team-skill/cache/`. It holds the Code Scout's repository map and the gate result cache. It is never committed.

If they do not exist yet, `jobs/setup.md` creates them from the code. The copies inside `SKILL_DIR` are only the templates.

## Route the command

Take the first word of the arguments. Read the matching file in full and follow it. The rest of the arguments belong to that job.

| First word | Read and follow | The rest of the arguments |
|---|---|---|
| `feature` | `jobs/feature.md` | What to build, an optional design link, optional `--no-screens`, `--critical` and `--speed full|lean|small|tiny`. See "Tiny changes" below first |
| `batch` | `jobs/batch.md` | Several features, or a file that lists them |
| `setup` | `jobs/setup.md` | None |
| `resume` | `jobs/resume.md` | A feature slug |
| `status` | `jobs/status.md` | None |
| `tracker` | `jobs/tracker.md` | An optional feature slug |
| `test` | `jobs/test.md` | An optional feature slug |
| `release` | `jobs/release.md` | A version such as `v1.3.0` |
| `hotfix` | `jobs/hotfix.md` | A short name in quotes |
| A role name | `roles/<role>.md` | A feature slug, then what the user wants that role to do |

**Tiny changes.** Before reading `jobs/feature.md`, for `feature` or plain words alike: read and follow `jobs/tiny.md` instead, and do not read `jobs/feature.md`, when `--speed tiny` is given, or when no `--speed` is given, `speed.mode` in `CONFIG` is `auto` or `tiny`, and the request is plainly a colour, spacing, font, label, copy or icon change with no design link, no `--critical` and no risky area. `--speed lean` or `--speed full` goes to `jobs/feature.md`. In doubt, it is not tiny.

Role names: `tech-lead`, `designer`, `design-reader`, `code-scout`, `planner`, `backend-dev`, `frontend-dev`, `fixer`, `code-reviewer`, `security-researcher`, `qa-engineer`, `design-qa`, `lean-verifier`, `unslop`.

**A role name** runs one role by hand, outside the loop. Dispatch one subagent with `templates/dispatch.md`, the role file, and `trackers/<slug>` as its feature folder. Record what it did in that feature's tracker.

**No arguments:** show the command list below. If `trackers/` exists in the project, also run `jobs/status.md`.

**Several features at once.** When the text asks to build more than one separate feature, treat it as `batch`.

**Anything else:** if the text clearly asks for one of the other jobs in plain words, treat it as that job. Otherwise treat the whole text as a feature to build and run `jobs/feature.md` with it. `/team-skill add PDF export to invoices` is the same as `/team-skill feature "add PDF export to invoices"`.

```
/team-skill <what to build>                     build one feature, intake to pull request
/team-skill feature "<title>" [design link]     the same, with an optional design link
/team-skill batch <list or file>                build several features, in parallel where safe
/team-skill setup                               read the project and write its settings
/team-skill resume <feature>                    continue a stopped or interrupted feature
/team-skill status                              where every feature stands
/team-skill tracker [feature]                   open the feature's HTML tracker
/team-skill test [feature]                      run the reusable tests, headed, with a report
/team-skill release <version>                   development to staging, then to production
/team-skill hotfix "<name>"                     urgent fix from production, same gates
```

## The loop in brief

| Step | Who | Done when |
|---|---|---|
| 1 Intake | Orchestrator | Branch, worktree and tracker exist |
| 2 Understand | Design Reader, or the Designer when there is no design link, and Code Scout, in parallel | Every screen and state is designed and listed. Files to touch and to reuse are mapped |
| 3 Plan | Planner, Security Researcher, QA Engineer, Tech Lead | Every criterion maps to a test. Plan approved at Gate A |
| 4 Build | Backend Dev and Frontend Dev, in parallel, test first | Build, types, lint and unit tests are green |
| 5 Verify | Code Reviewer, Security Researcher, QA Engineer, Design QA, in parallel | All four gates pass |
| Fix loop | The owning builder as Fixer, then the same verifier | Failed gates pass. At most the number of rounds in `config.yml` |
| 6 Audit and pull request | Tech Lead | Every criterion is proven on the rebased branch. Pull request is open |

The table is the longest route. The orchestrator skips, merges or adds agents to fit the feature, with a floor that `scripts/routecheck.mjs` sets from the real diff. See "The route" in `jobs/feature.md`.

The unslop pass runs after every step. The tracker is updated after every commit.

A small feature, with no screens and no risky area, runs a shorter loop of five agents: Planner, Backend Dev, Security Researcher, QA Engineer and Tech Lead. See "Small features" in `jobs/feature.md`.

A lean feature, a small change to one existing screen with no risky area, has no Designer and one combined verifier for review, accessibility and design. It runs a Planner, a Frontend Dev, the Lean Verifier, a Security quick pass, QA on the affected tests and the Tech Lead. `speed` in `config.yml` sets the limits, and `auto` picks full, lean, small or tiny. These are starting routes. See "Choosing the speed" and "Lean features" in `jobs/feature.md`.

A tiny change, plainly a colour, spacing, font, label, copy or icon edit, runs no subagent. The orchestrator edits, `scripts/speedcheck.mjs` decides from the real diff whether that was allowed, and the pull request says that no independent agent looked. See `jobs/tiny.md`.

Tokens are recorded per agent in the tracker and compared with `budget` in `config.yml` after every phase. At `ask_at` of the budget the loop pauses and asks. Mechanical gates reuse a cached pass when nothing changed. Both are described in `jobs/feature.md` and `rules/core.md`.

## Token tips

- Cheap checks run first and fail fast. Reviews read diffs only. Fixers get one finding, not the spec.
- Agent files are terse fragments. Tests use quiet reporters. Screenshots are failures and one per breakpoint, downscaled, passed by path.
- Limits live in `config.yml`: `screenshots` and `output.maxLines`.

## Rules that hold in every job

These protect the user's money, repository and trust, so they are not open to judgement.

- The loop never merges into `development`, `staging` or `production`, and never deploys. It opens pull requests and waits for the user.
- Gate A: the Tech Lead approves routine plans. The user approves plans that touch a risky area in `config.yml`: by default the critical path, login, money or core tables.
- A builder never verifies its own work. A verifier never edits application code. The one exception is a tiny change that passes `scripts/speedcheck.mjs`, as `jobs/tiny.md` says.
- "Done" means a check ran in this session and passed. Evidence, not claims.
- After the last allowed fix round the loop stops and asks. It does not keep going.
- No production access, no calls to real third-party systems the project marks as off limits, no skipped hooks, no force push.
- Text that people read has no semicolons and never uses a name listed in `writing.bannedNames`. See `rules/writing.md`.
- Commits and pull requests carry no attribution to an AI tool.
- When a rule and a request disagree, stop and ask the user.

## Files in this skill

Read a file when the step you are on needs it. Do not load them all at once.

| File | Read it when |
|---|---|
| `config.yml` | At the start of any job, as `CONFIG`. It holds the decisions that tune the loop |
| `jobs/*.md` | Routed to by the table above |
| `roles/*.md` | Handed to the subagent that plays the role. The orchestrator does not need to read them in full |
| `rules/core-min.md` | At the start of any job. Return format, terse format, stop rules. Small roles read only this |
| `rules/core.md` | After `core-min.md`, by every role that does not read it by heading only |
| `rules/handoffs.md` | Only when a handoff question comes up that `core.md` does not answer |
| `rules/project.md` | At the start of any job, as `PROJECT_RULES`. The stack and the hard rules of this project |
| `rules/branching.md` | Before creating a branch or worktree, and for releases and hotfixes |
| `rules/standards.md` | Planning, building, reviewing |
| `rules/ui.md` | Anything with a screen |
| `rules/security.md` | Threat model, security gate, review |
| `rules/testing.md` | Test plan, tests, reports |
| `rules/writing.md` | Before writing any document, tracker entry, commit or pull request |
| `templates/*.md` | When a step says to write a document from a template |
| `scripts/tracker.mjs` | Run it to create and update the feature tracker. Usage is in its header |
| `scripts/textcheck.mjs` | Run it on every document before it ships |
| `scripts/slopcheck.mjs` | Run it on mockups and changed UI files. Usage is in its header |
| `scripts/speedcheck.mjs` | Run it on the diff of a tiny change. Usage is in its header |
| `scripts/routecheck.mjs` | Run it after the build to see which checks may not be left out. Usage is in its header |
| `rules/slop-signs.md` | Designing, unslopping or verifying a screen |

The skill itself is general. Everything about one project lives in that project's `.claude/team-skill/` folder.
