# Stop report: <feature title>

## Summary

<Line 1: the result.>
<Line 2: the counts.>
<Line 3: the concerns, or none.>
<Lines 4 and 5: what the reader needs to know first.>

<DD/MM/YYYY> · Branch `feature/<slug>` · Stopped after fix round <n> of <limit>

The loop stopped because a gate is still failing after the allowed number of fix rounds. No more work will be done until you choose.

## What still fails

| Gate | Finding | Where | Failing test |
|---|---|---|---|
| | | | |

## What was tried

| Round | Change made | Result |
|---|---|---|
| 1 | | |
| 2 | | |
| 3 | | |

## Why it is likely stuck

<One short paragraph. Usually the spec, the design or the contract is the cause, not a line of code.>

## Your options

1. **Change the spec.** <What would change and what it costs.>
2. **Give a hint.** <What information would unblock it.>
3. **Take it over.** The branch and worktree are ready at `.worktrees/<slug>`.
4. **Drop the feature.** The branch stays until you delete it.

Run `/team-skill resume <slug>` with your choice to continue.

## What is safe as it stands

<Which parts are done and green, so nothing has to be redone.>
