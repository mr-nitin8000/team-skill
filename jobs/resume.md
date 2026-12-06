# Job: resume

Continue a feature that stopped or was interrupted.

Argument: the feature slug. With no argument, list the features that are not done and ask which one.

## Steps

1. Check the worktree `.worktrees/<slug>` exists and is on `feature/<slug>`. If it is missing, create it again from the existing branch with `git worktree add .worktrees/<slug> feature/<slug>`.
2. Read `.worktrees/<slug>/trackers/<slug>/data.json`. It is the source of truth. Trust it and `git log` over your own memory of earlier work.
3. With the worktree as the working directory, run `node <SKILL_DIR>/scripts/tracker.mjs commits trackers/<slug>` to catch commits made since the last update.
4. Decide where to continue from the `step` and `waitingFor` fields:

| State | What to do |
|---|---|
| `intake`, `understand`, `plan`, `build`, `verify` | Check which output files of that step exist under `docs/` and `findings/`. Continue `jobs/feature.md` from the first piece that is missing |
| `fix` | Read `findings/round-<n>.md` and the fixes files. Continue the fix loop at the first step not done |
| `waitingFor` is `your plan approval` | Show the plan summary again and wait |
| `step` is `audit` and `waitingFor` is `your merge` | Check whether the pull request in `prUrl` is merged. If yes, run "After the merge" in `jobs/feature.md`. If not, say it is still waiting |
| `stopped` | Show `reports/stop-report.md`. Ask the user which option they choose. A new instruction from the user starts one more fix round |
| `done` | Say the feature is finished and give the tracker path |

5. If the tracker or the log shows an agent that stopped on an API or usage-limit error, record the stop in the tracker. Then resume the same role from its own transcript, or start that role again from its dispatch file. Never mark its gate passed.
6. Run `node <SKILL_DIR>/scripts/tracker.mjs tokens <feature folder>` and read the total against the budget. If `waitingFor` is `your decision on the token budget`, show the total and ask the user again. Do not start an agent first. Reuse `CACHE_DIR/gates/<slug>.json` as `rules/core.md` says, since a resumed tree that did not change needs no repeat of a passed gate.
7. Add a log entry that the feature was resumed, and from which step.

Never redo a step whose outputs exist and whose commits are on the branch. Never skip a step because it "probably ran".
