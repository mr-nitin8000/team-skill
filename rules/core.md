# Core rules

Read `rules/core-min.md` first. This file holds the rest: how a dispatch is built, how to read inputs, the gate cache, re-checks and parallel agents. Small roles read it by heading only. Every agent also reads the "Hard rules" and "Commands" sections of `rules/project.md`. Your role file names any other rules file or section you need. Read only those.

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

The browser suite is cached too, in an entry named `browser`, but only for an identical tree: reuse it only when `git diff --quiet <commit> HEAD -- . ':(exclude)trackers'` exits 0 and the worktree is clean. After any code change it is never reused. The QA gate, Design QA and the Tech Lead audit cite it as `cached at <commit>` instead of running the suite again on a tree that did not change.

The cache never replaces the security suite, which always runs again, nor code review, the design check of a changed screen or the audit. Any change to a file under `paths` makes the entry stale, so a rebase that moved the tree always forces a real run.

## Re-checks after a fix round

From round 2 on, check only the files changed since the previous round (`git diff --name-only <previous round head>..HEAD`) and the files that depend on them: callers, importers and the tests of those files. Find dependents with a search for the changed symbols. Round 1 always reads the whole diff. Say in your detail file which files you re-checked and how you found the dependents.

## Parallel agents and processes

- Each parallel agent works in its own worktree, on its own port, and runs git commands only for that worktree. Its port is `QA_PORT`, the base port plus an offset for each agent.
- Git rules for agents that run at the same time are in `rules/core-min.md`, section "Git in parallel".
- Do not share in-memory stores or preview folders between agents. Each uses its own.
- Every process an agent starts is stopped before it returns. The orchestrator checks for leftovers before it removes a worktree.
