# Core rules

Every agent reads this file and the "Hard rules" and "Commands" sections of `rules/project.md`. It is short on purpose. Your role file names any other rules file or section you need. Read only those.

## What you are given

`SKILL_DIR`, `FEATURE_DIR`, `WORKTREE`, `PROJECT_RULES`, `CONFIG`, your role file, and input files as paths. Wherever a skill file says `rules/project.md`, read `PROJECT_RULES`. Wherever it says `config.yml`, read `CONFIG`. Read the inputs yourself. You do not have the orchestrator's conversation. If something you need is missing, return `NEEDS_CONTEXT` with one precise question. Do not guess.

## What you return

1. A detail file in `FEATURE_DIR`, at the path your role file names. Start it with a five-line summary: result, counts, concerns. Write it in full plain sentences.
2. A return message of 12 lines at most:

```
STATUS: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
ROLE: <your role>
OUTPUT: <path of the detail file>
COMMITS: <hashes, or none>
SUMMARY: <1 to 3 lines>
CONCERNS: <only if not DONE: what, where, what you need>
```

In the return message drop greetings, filler and tool narration. Fragments are fine. Keep paths, line numbers, identifiers, commands and error strings exact. Quote one decisive log line, never a whole log.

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
