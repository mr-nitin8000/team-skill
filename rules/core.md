# Core rules

Every agent reads this file and the "Hard rules" and "Commands" sections of `rules/project.md`. It is short on purpose. Your role file names any other rules file or section you need. Read only those.

## What you are given

`SKILL_DIR`, `FEATURE_DIR`, `WORKTREE`, `PROJECT_RULES`, `CONFIG`, your role file, and input files as paths. `PROJECT_RULES` and `CONFIG` are absolute paths, because setup files are not committed and a worktree does not have them. Wherever a skill file says `rules/project.md`, read `PROJECT_RULES`. Wherever it says `config.yml`, read `CONFIG`. Read the inputs yourself. You do not have the orchestrator's conversation. If something you need is missing, return `NEEDS_CONTEXT` with one precise question. Do not guess.

## How your dispatch is built

Every dispatch has the same two parts. Part 1 is the shared prefix: identical bytes for every agent of the feature, holding these rules and the paths. Part 2 is the task and comes last. The order exists so the provider can cache the prefix. Do not ask for the prefix to be reworded, and do not paste task text into it.

## Reading what you are given

- Inputs are paths. Where one names a section, find that heading with a search and read until the next heading of the same level. Do not read the rest of the document.
- Your role file lists the rules files to read and the ones to skip. Rules files are large: `standards.md` and `ui.md` about 9k characters each, `testing.md` about 5k. Open only those listed under Read, and only the sections named. Every file you open is paid for again on each turn.
- Findings, specs and plans stay in files. Write findings to your detail file, not into your return message.

## Gate result cache

Build, types, lint, unit tests and the text check are mechanical gates. Their passes are saved so an unchanged tree is not checked twice. The file is `CACHE_DIR/gates/<slug>.json`, one entry per gate:

```
{ "test": { "result": "pass", "commit": "<hash>", "command": "<exact command>", "paths": ".", "at": "<ISO time>", "summary": "<last line of output>" } }
```

Before you run one of these gates:

1. Read its entry. Reuse it only when `result` is `pass`, `command` is the same, the worktree is clean, and `git diff --quiet <commit> HEAD -- <paths> ':(exclude)trackers'` exits 0. For the text check, `paths` is the list of files it read and the exclude is left off.
2. When reuse holds, skip the run. Write `cached pass at <commit>, <time>: <summary>` in your detail file as the evidence.
3. Otherwise run it. After a pass on a clean tree, re-read the file and replace only that gate's entry with the current `HEAD`. Never save a fail. Never touch another gate's entry.

The cache covers only these mechanical gates. It never replaces browser tests, the security suite, design QA, code review or the audit. Any change to a file under `paths` makes the entry stale, so a rebase that moved the tree always forces a real run.

## Re-checks after a fix round

From round 2 on, check only the files changed since the previous round (`git diff --name-only <previous round head>..HEAD`) and the files that depend on them: callers, importers and the tests of those files. Find dependents with a search for the changed symbols. Round 1 always reads the whole diff. Say in your detail file which files you re-checked and how you found the dependents.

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

## Parallel agents and processes

- Each parallel agent works in its own worktree, on its own port, and runs git commands only for that worktree. Its port is `QA_PORT`, the base port plus an offset for each agent.
- If git fails on `index.lock`, wait a moment and retry once. Never delete another agent's lock.
- Do not share in-memory stores or preview folders between agents. Each uses its own.
- Every process an agent starts is stopped before it returns. The orchestrator checks for leftovers before it removes a worktree.

## When the user cannot be asked

In an unattended run, never block. Write the question to `reports/questions-for-user.md` in the main worktree's tracker folder, take the safest default, record the default in the tracker and continue.

## Findings

Verifiers write one line per finding, sorted by file then line, with an owner (`backend-dev` or `frontend-dev`), and end with totals:

```
<path>:<line>: <CRITICAL|HIGH|MEDIUM|LOW>: <problem>. <fix>.
```

`CRITICAL` and `HIGH` block a gate.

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
