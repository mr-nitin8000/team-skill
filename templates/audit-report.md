# Audit report: <feature title>

## Summary

<Line 1: the result.>
<Line 2: the counts.>
<Line 3: the concerns, or none.>
<Lines 4 and 5: what the reader needs to know first.>

Tech Lead audit · <DD/MM/YYYY> · Branch `feature/<slug>` at `<commit>` · Rebased on `development` at `<commit>`

## Result

<AUDIT_PASSED or AUDIT_FAILED>, in one sentence.

## Acceptance criteria

| Id | Proven by | Result in the latest run |
|---|---|---|
| A1 | `<test file>` · <test name> | Pass |
| S1 | | |

Criteria proven: <n> of <n>

## Findings

| Id | Severity | Fixed in | Regression test |
|---|---|---|---|
| F1 | HIGH | `<commit>` | `<test>` |

Open `CRITICAL` or `HIGH` findings: <n>

## Hard rules

| Rule | Checked how | Result |
|---|---|---|
| <each hard rule from rules/project.md> | | |
| Every server action checks session and permission | | |
| Audit entry on every state change | | |
| No secrets or personal data in logs | | |

## Migrations

| Migration | Up | Down |
|---|---|---|
| | | |

## Rebase

Rebase: <rebased | skipped, with the reason | merged instead>. Method: <plain rebase | --rebase-merges | squashed first>

Conflicts: <n>. How each was resolved:

- `<file>`: <what was kept from each side>

## Checks run on the rebased branch

```
<command>
<its last lines>
```

| Check | Result |
|---|---|
| Build | |
| Type check | |
| Lint | |
| Unit tests | <n> passed |
| Browser suite, whole | <n> passed |
| Security suite | <n> passed |

## Notes for the reviewer

<Decisions taken, anything left open, anything the user should look at first.>

## Pull request

<link>
