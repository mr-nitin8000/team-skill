# Threat model: <feature title>

## Summary

<Line 1: the result.>
<Line 2: the counts.>
<Line 3: the concerns, or none.>
<Lines 4 and 5: what the reader needs to know first.>

Written: <DD/MM/YYYY>

## What is worth protecting

| Asset | Why it matters |
|---|---|
| | |

## Who could abuse it

| Actor | What they have | What they might want |
|---|---|---|
| Another client | A valid session | |
| Staff with a lower role | | |
| Staff outside the client's group | | |
| Outsider | No account | |

## Where input enters

| Entry point | Input | Validated by |
|---|---|---|
| | | |

## Abuse cases

| Id | Actor | Attempt | Must happen instead | Test idea |
|---|---|---|---|---|
| S1 | | | | |

Each row is also an acceptance criterion in the spec.

## Checks that apply

From `rules/security.md`.

| Check | Applies | How it will be proven |
|---|---|---|
| 1 Authentication | | |
| 2 Access control | | |
| 3 Input validation | | |
| 4 Secrets | | |
| 5 CORS and headers | | |
| 6 Rate limiting | | |
| 7 Error handling | | |
| 8 Database | | |
| 9 Logging and audit | | |
| 10 Rollback | | |
| Project hard rules | | |

## For the user

Decisions that need infrastructure or policy and are not coded around:

- <…>
