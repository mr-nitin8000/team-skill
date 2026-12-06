---
name: team-skill
description: Runs an autonomous feature development loop with role-based subagents (tech lead, planner, backend and frontend developers, code reviewer, security researcher, QA engineer, design QA), with quality gates, a fix loop, a live HTML tracker per feature and release branching. Use when the user runs /team-skill, or asks to build a feature from a design link, resume a feature, see feature status, open a feature tracker, run the reusable tests, cut a release or start a hotfix.
argument-hint: "[feature|resume|status|tracker|test|release|hotfix|role-name] [arguments]"
metadata:
  author: Mr. Nitin
  github: https://github.com/mr-nitin8000
---

# team-skill

One skill that builds features through a team of agents. Builders write the code. Separate verifiers review it, attack it, test it in a real browser and compare it with the design. A Tech Lead checks the plan, audits the evidence and opens the pull request. The user merges.

Arguments passed: `$ARGUMENTS`

Skill folder: `${CLAUDE_SKILL_DIR}`. Call it `SKILL_DIR`. If that placeholder was not replaced with a real path, find the folder that holds this file: look for `team-skill/SKILL.md` under `.claude/skills` in the project, then in the user's home folder.

## Route the command

Take the first word of the arguments. Read the matching file in full and follow it. The rest of the arguments belong to that job.

| First word | Read and follow | The rest of the arguments |
|---|---|---|
| `feature` | `jobs/feature.md` | A title in quotes, an optional design link, optional `--no-screens` and `--critical` |
| `resume` | `jobs/resume.md` | A feature slug |
| `status` | `jobs/status.md` | None |
| `tracker` | `jobs/tracker.md` | An optional feature slug |
| `test` | `jobs/test.md` | An optional feature slug |
| `release` | `jobs/release.md` | A version such as `v1.3.0` |
| `hotfix` | `jobs/hotfix.md` | A short name in quotes |
| A role name | `roles/<role>.md` | A feature slug, then what the user wants that role to do |

Role names: `tech-lead`, `design-reader`, `code-scout`, `planner`, `backend-dev`, `frontend-dev`, `fixer`, `code-reviewer`, `security-researcher`, `qa-engineer`, `design-qa`, `unslop`.

**A role name** runs one role by hand, outside the loop. Dispatch one subagent with `templates/dispatch.md`, the role file, and `trackers/<slug>` as its feature folder. Record what it did in that feature's tracker.

**No arguments:** show the command list below. If `trackers/` exists in the project, also run `jobs/status.md`.

**Anything else:** if the text clearly asks for one of the jobs in plain words, treat it as that job. Otherwise show the command list and ask which one.

```
/team-skill feature "<title>" <design link>     build one feature, intake to pull request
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
| 2 Understand | Design Reader and Code Scout, in parallel | Every screen and state is listed. Files to touch and to reuse are mapped |
| 3 Plan | Planner, Security Researcher, QA Engineer, Tech Lead | Every criterion maps to a test. Plan approved at Gate A |
| 4 Build | Backend Dev and Frontend Dev, in parallel, test first | Build, types, lint and unit tests are green |
| 5 Verify | Code Reviewer, Security Researcher, QA Engineer, Design QA, in parallel | All four gates pass |
| Fix loop | The owning builder as Fixer, then the same verifier | Failed gates pass. At most the number of rounds in `config.yml` |
| 6 Audit and pull request | Tech Lead | Every criterion is proven on the rebased branch. Pull request is open |

The unslop pass runs after every step. The tracker is updated after every commit.

A small feature, with no screens and no risky area, runs a shorter loop of five agents: Planner, Backend Dev, Security Researcher, QA Engineer and Tech Lead. See "Small features" in `jobs/feature.md`.

## Rules that hold in every job

These protect the user's money, repository and trust, so they are not open to judgement.

- The loop never merges into `development`, `staging` or `production`, and never deploys. It opens pull requests and waits for the user.
- Gate A: the Tech Lead approves routine plans. The user approves plans that touch a risky area in `config.yml`: by default the critical path, login, money or core tables.
- A builder never verifies its own work. A verifier never edits application code.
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
| `config.yml` | At the start of any job. It holds the decisions that tune the loop |
| `jobs/*.md` | Routed to by the table above |
| `roles/*.md` | Handed to the subagent that plays the role. The orchestrator does not need to read them in full |
| `rules/core.md` | At the start of any job. The short rules every agent follows |
| `rules/handoffs.md` | Only when a handoff question comes up that `core.md` does not answer |
| `rules/project.md` | At the start of any job. The stack and the hard rules of this project |
| `rules/branching.md` | Before creating a branch or worktree, and for releases and hotfixes |
| `rules/standards.md` | Planning, building, reviewing |
| `rules/ui.md` | Anything with a screen |
| `rules/security.md` | Threat model, security gate, review |
| `rules/testing.md` | Test plan, tests, reports |
| `rules/writing.md` | Before writing any document, tracker entry, commit or pull request |
| `templates/*.md` | When a step says to write a document from a template |
| `scripts/tracker.mjs` | Run it to create and update the feature tracker. Usage is in its header |
| `scripts/textcheck.mjs` | Run it on every document before it ships |

To use this skill on another project, replace `rules/project.md` and `config.yml`. Everything else is general.
