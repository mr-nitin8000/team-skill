# Re-check: <feature title>, round <n>

## Summary

<Line 1: the result.>
<Line 2: the counts.>
<Line 3: the concerns, or none.>
<Lines 4 and 5: what the reader needs to know first.>

## Fix diff

<Commit range and the files it touches.>

## Files to re-check

Changed since the previous round, and the files that depend on them. Verifiers re-check these and no others.

| File | Changed or dependent |
|---|---|
| | |

## Fast gates, always rerun

| Gate | Result |
|---|---|
| Build | |
| Types | |
| Lint | |
| Whole unit suite | |

A gate may cite a cached pass from `rules/core.md` when nothing it covers changed. Write `cached at <commit>` in the Result column.
| Code review of the fix diff | |

## Gates decided by the Tech Lead

| Gate | Rerun | Why, from what the diff touches |
|---|---|---|
| Browser | yes or no | |
| Design | yes or no | |
| Security | yes or no | |
