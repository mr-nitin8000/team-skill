# Job: batch

Build several features from one request. Each feature gets its own loop, branch, worktree, tracker and pull request. You run all the loops yourself and send their agents side by side.

Arguments: a list of features, or the path of a file that holds the list, one feature per line.

Before you start, read `jobs/feature.md`. Every rule there holds for each feature. This file adds only what is about running many.

## 1. Sort the work

1. Give each feature a slug, a one line goal, the files it likely touches and a starting speed. Search the code for this. Do not send an agent for it unless you cannot tell.
2. Two items that are really one change become one feature. Say so.
3. A feature **depends** on another when it needs its code, shares a file, a schema, a shared component or a migration with it. When in doubt, it depends.
4. Put them in **waves**. A wave holds features that do not depend on each other. At most `batch.maxParallel` in `CONFIG` run at once.
5. Write the plan to `trackers/batch-<date>.md`: waves, speed and route of each, and what waits for what. Show it to the user in a few lines and wait for one answer before you start. An unattended run does not wait.

## 2. Run the loops

- Each feature takes its own route, as "The route" in `jobs/feature.md` says. A colour fix does not get the loop of a payment feature.
- Send the dispatches of different features in the same message. Each agent works in its own feature's worktree with its own `QA_PORT`. Nothing is shared: no database, store or server.
- Work that several features need is done once: one dependency install per lockfile, one repository map, one test tooling setup.
- When a slot frees up, start the next ready feature. Do not wait for the whole wave.
- A tiny item follows `jobs/tiny.md`.

## 3. Dependencies and merges

The loop never merges. A feature that depends on an unmerged one waits. Tell the user which pull request to merge to unblock it. Branch it from the other feature branch only when the user says to stack them, and say so in its pull request.

## 4. One feature does not stop the others

A feature that is blocked, out of fix rounds or waiting for the user is set aside with its `waitingFor`. The rest go on. Collect the questions and ask them together, not one at a time. A risky feature still waits for its own plan approval.

## 5. Budget

Each feature keeps its own `budget`. Before you start, tell the user the number of features and that the total is up to that many budgets, marked as an estimate. When the host reports a usage limit, finish the agents that run, start no more and report where each feature stands.

## 6. Report

One table: feature, route, status, pull request, skipped checks, tokens, what it waits for. Then `TRK index trackers --worktrees .worktrees`.
