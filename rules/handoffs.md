# Handoffs between agents

Every agent in the loop reads this file. It fixes how agents talk to each other so the orchestrator's context stays small and nothing is lost between steps.

## What you receive

The orchestrator starts you with a dispatch message that contains:

- `SKILL_DIR`: absolute path of this skill folder. Role files and rules live here.
- `FEATURE_DIR`: absolute path of `trackers/<feature>/` in the project. All working documents live here.
- `WORKTREE`: absolute path of the git worktree you work in.
- Your role file path. Read it first, fully.
- The input files for your step, as paths. Read them yourself. Nothing is pasted.
- Decisions already taken that your inputs cannot tell you.

You do not have the orchestrator's conversation. If something you need is missing, say so with `NEEDS_CONTEXT` instead of guessing.

## What you return

Return two things.

1. A detail file written into `FEATURE_DIR`, at the path your role file names. Agent-only files are terse fragments. Files a person reads are written in full sentences.
2. A short return message to the orchestrator, 12 lines at most, in this shape:

```
STATUS: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
ROLE: <your role>
OUTPUT: <path of the detail file>
COMMITS: <hashes, or none>
SUMMARY: <what was done, 1 to 3 lines>
CONCERNS: <only if not DONE: what, where, what you need>
```

Status meanings:

- `DONE`: the step's exit rule in your role file is met and you checked it yourself.
- `DONE_WITH_CONCERNS`: exit rule met, but something should be looked at. Name it.
- `BLOCKED`: you cannot finish. Say what stops you and what you tried.
- `NEEDS_CONTEXT`: a question only the orchestrator, the Tech Lead or the user can answer. Ask one precise question.

## Style of the return message

The return message goes straight into the orchestrator's context, so keep it tight.

- Drop greetings, filler, hedging and narration of which tools you ran.
- Fragments are fine. Shape each line as: thing, what happened, why, what is next.
- Keep exact: file paths with line numbers, identifiers, commands, error strings, commit hashes.
- Quote only the one decisive line of a log, never the whole log.
- Do not shorten identifiers or invent abbreviations. Common ones such as DB, API and HTTP are fine.

Switch back to full sentences when a fragment could be misread: security warnings, anything irreversible, and ordered steps.

## Terse internal format

Files that only agents read are fragments, not prose: findings, plan check, re-check, handoffs, dispatch returns, threat model and test plan. No filler, no pleasantries. One line per finding: `path:line severity problem fix`. See "Terse internal format" in `rules/core.md`.

Human-facing text is always full plain sentences: the feature report, pull request description, stop report, tracker text, audit report summary and commit messages. See `rules/writing.md`.

## Findings

A verifier reports each finding on one line, then adds detail below it only when needed:

```
<path>:<line> <SEVERITY> <problem> <fix>
```

Severity is one of `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`. `CRITICAL` and `HIGH` block the gate. Sort findings by file, then line. End with a count per severity. If there is nothing to report, write `No findings.`

Each finding names an owner: `backend-dev` or `frontend-dev`. The owner is whoever wrote the file.

## Evidence over claims

"Done" means the check ran and passed in this session. Paste the command and its last lines into your detail file. Never write that tests pass, a bug is fixed or a build is clean unless you ran it and saw it. If you could not run something, say so plainly.

## File scope

Edit only the paths your role file allows. If the right fix lies outside your scope, do not make it. Report it as a concern with the path and the reason. Two agents never edit the same file in the same step.
