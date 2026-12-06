# Spec: <feature title>

## Summary

<Line 1: the result.>
<Line 2: the counts.>
<Line 3: the concerns, or none.>
<Lines 4 and 5: what the reader needs to know first.>

Feature: `<slug>` · Branch: `feature/<slug>` · Written: <DD/MM/YYYY>

## Goal

<One sentence: what the user can do after this feature that they could not do before.>

## Scope

In:
- <…>

Out, and why:
- <…>

## Acceptance criteria

Each is one behaviour a test can prove.

| Id | Given | When | Then |
|---|---|---|---|
| A1 | <starting state> | <what the user or system does> | <what must happen> |
| A2 | | | |

Do not write a criterion that needs both a `disabled` attribute and kept focus on one control. Use `aria-disabled` with focus kept, or `disabled` with focus moved to a named element.

Security criteria, added by the Security Researcher:

| Id | Actor | Attempt | Must happen instead |
|---|---|---|---|
| S1 | | | |

## Test cases

Only when the spec has fewer criteria than `testPlanFoldMaxCriteria`. One row per criterion: id, start state, steps, result to assert. Test files use the extension in `tests.ext` of `config.yml`, for example `tests/security/<feature>.sec.<ext>`. Otherwise delete this section and use the QA test plan.

## Contract

Shared by backend and frontend. Lives in `packages/shared`. Exact names.

```ts
// schemas, types, action and endpoint signatures
```

## Data

| Table | Change | Index | Way back |
|---|---|---|---|
| | | | |

## Events and settings

| Name | When it is sent | Who reads it |
|---|---|---|
| | | |

Settings that must reach the fast path through the outbox: <list or "none">

## File map

| File | Create or change | Its single job |
|---|---|---|
| | | |

## Tasks

### T0 · contract · backend

Files: <…>
Steps:
1. <…>

### T1 · <name> · backend

Files to create or change: <…>
Test file: <…>
Uses from the contract: <…>
Provides: <…>
Steps:
1. Write the failing test: <what it asserts>
2. Run `<command>` and see it fail
3. Write the code
4. Run `<command>` and see it pass
5. Commit: `<type(scope): summary>`

### T2 · <name> · frontend

<same shape>

## Risk

Speed: <small, lean or full>
Touches the critical path: <yes or no>
Touches login, money or core tables: <yes or no, and which>

## Criteria to tasks

| Criterion | Tasks | Test |
|---|---|---|
| A1 | T1, T2 | <test file and name> |
