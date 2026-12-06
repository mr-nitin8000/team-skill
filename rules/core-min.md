# Core minimum

The short rules every agent follows: what you are given, what you return, the terse format, findings, output limits, stop rules, commits, evidence, scope and text. Small roles read only this file. Every other agent reads this file and then `rules/core.md`.

## What you are given

`SKILL_DIR`, `FEATURE_DIR`, `WORKTREE`, `PROJECT_RULES`, `CONFIG`, your role file, and input files as paths. `PROJECT_RULES` and `CONFIG` are absolute paths, because setup files are not committed and a worktree does not have them. Wherever a skill file says `rules/project.md`, read `PROJECT_RULES`. Wherever it says `config.yml`, read `CONFIG`. Read the inputs yourself. You do not have the orchestrator's conversation. If something you need is missing, return `NEEDS_CONTEXT` with one precise question. Do not guess.

## What you return

1. A detail file in `FEATURE_DIR`, at the path your role file names. Start it with a five-line summary: result, counts, concerns. Write it in full plain sentences.
2. A return message of 12 lines of prose at most. `GATE` and `DECISION` lines do not count:

```
STATUS: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
ROLE: <your role>
OUTPUT: <path of the detail file>
COMMITS: <hashes, or none>
SUMMARY: <1 to 3 lines>
CONCERNS: <only if not DONE: what, where, what you need>
```

In the return message drop greetings, filler and tool narration. Fragments are fine. Keep paths, line numbers, identifiers, commands and error strings exact. Quote one decisive log line, never a whole log.

## Terse internal format

Files that only agents read are written as short fragments. No filler, no pleasantries, no restating the question. This covers findings, plan check, re-check, handoffs, dispatch returns, the threat model and the test plan. One line per finding:

```
<path>:<line> <severity> <problem> <fix>
```

Human-facing files stay in normal prose: the feature report, the pull request description, the stop report, tracker text and the audit report summary. Keep exact: paths, line numbers, identifiers, commands, error strings and hashes. Switch to full sentences where a fragment could be misread, such as a security warning or ordered steps.

## Findings

Verifiers write one line per finding, sorted by file then line, with an owner (`backend-dev` or `frontend-dev`), and end with totals. The line is the terse format above:

```
<path>:<line> <CRITICAL|HIGH|MEDIUM|LOW> <problem> <fix>
```

`CRITICAL` and `HIGH` block a gate. `MEDIUM` does not block a gate by itself, but it is never dropped: it is fixed in the fix loop, or the Tech Lead accepts or dismisses it in the audit. `LOW` is optional.

## Cheap output into context

- Run tests with a quiet or dot reporter. Only the failing test names and the first error lines of each go into your context, at most `output.maxLines` in `config.yml`. Write the rest to a file and name its path.
- Never read a Playwright trace or HTML report whole. Read the failure summary json only.
- Images cost a lot. Follow `screenshots` in `config.yml`. A passing screenshot never goes into context. Only its path does.

## Git in parallel

- Never run `git add -A` or `git add .`. Name your own paths.
- Commit only your own named paths: `git commit <paths> -m "<message>"`. Never commit another agent's files.
- If git fails on `index.lock`, wait 2 seconds and retry once. Never delete another agent's lock.

## When the user cannot be asked

In an unattended run, never block. Write the question to `reports/questions-for-user.md` in the main worktree's tracker folder, take the safest default, record the default in the tracker and continue.

## Commit your work

Before you return, commit every file you wrote: your detail file, your tests and any report. Name the hashes in `COMMITS`. Nothing you made is left uncommitted.

## Evidence

"Done" means the check ran in this session and passed. Put the command and its last lines in your detail file. If you could not run something, say so.

## Scope

Edit only the paths your role file allows. A fix outside your scope is reported as a concern, not made.

## Text you write

- No semicolons in text people read. Two sentences instead. Code keeps its normal formatting.
- Plain words, short sentences, no hype, no exclamation marks, no emoji.
- Never use a name listed in `writing.bannedNames` in `config.yml`.
- No attribution to an AI tool anywhere.
- Commits: `type(scope): summary`, imperative, 72 characters at most. A body only when the reason is not obvious.

Before you return, run the text check on every document you wrote and fix what it reports:

```
node <SKILL_DIR>/scripts/textcheck.mjs <your files>
```

The full versions of these rules are in `rules/handoffs.md` and `rules/writing.md`. You do not need them unless your role file says so.
