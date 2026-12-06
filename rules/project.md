# Project rules

This is the only file in the skill that describes your project. Fill it in before the first feature. Every agent reads the "Hard rules" and "Commands" sections before working. The other sections are read when a step needs them.

Replace every line in angle brackets. Delete a section that does not apply. Keep the headings, because the agents look for them by name.

## What is being built

<Two or three sentences. Who uses the product and what it does for them.>

Product name, domain and contact details are settings. Never hard-code a company, person, phone number or email address.

## Stack

| Layer | Choice |
|---|---|
| Web app | <for example Next.js with shadcn/ui and Tailwind> |
| API | <for example NestJS, FastAPI, Express> |
| Database | <for example PostgreSQL with Drizzle> |
| Validation | <for example zod schemas shared by client and server> |
| Design tool | <for example Claude Design or Figma, where the design links come from> |
| Icons | <the icon set, also set in config.yml> |
| Hosting and pipeline | <where it runs and what builds it> |

Repository layout:

```
<folder>        <what lives there>
tests/          e2e, security, api, pages, fixtures
trackers/       one folder per feature
```

## Commands

Run from the root of the worktree.

| Purpose | Command |
|---|---|
| Install | <for example `pnpm install`> |
| Build | <for example `pnpm build`> |
| Type check | <for example `pnpm typecheck`> |
| Lint | <for example `pnpm lint`> |
| Unit tests | <for example `pnpm test`> |
| Dev server | <for example `pnpm dev`> |
| Browser and security tests | The `qa` scripts in `rules/testing.md`, for example `pnpm qa` |

The **baseline** is install, type check, lint and unit tests. The **build check** is build, type check, lint and unit tests.

If a script does not exist yet, the first feature that needs it adds it under exactly this name. In a repository with no code yet there is nothing to run. Say so and continue.

## Hard rules

These are never traded for speed or convenience. A plan or change that breaks one is rejected by the Tech Lead, and the audit checks each one.

1. <A rule that must always hold, for example: every state-changing action writes an audit entry.>
2. <For example: tokens, secrets and personal data never appear in logs.>
3. <For example: the API is not public. Only the load balancer accepts traffic from the internet.>

## Critical path

The part of the system where a mistake costs the most: payments, orders, medical data, anything you name. Features that touch it run with `--critical` and always need your plan approval.

- What counts as the critical path: <the modules or services, or "none">
- Extra checks for critical-path features: <for example a latency budget, a load test, a sandbox run>
- Extra checks before a critical-path release: <for example one full day in the sandbox on staging>

## Sandbox

- Third-party systems the loop must never call for real: <for example the payment provider, the email service>
- How tests reach them instead: <for example a mock server, the provider's test mode>
- Safe immediate steps during an incident: <for example a feature flag, pausing a job>

## Product behaviour agents must know

- <Rules of the product that are not obvious from the code, one per line.>

When a rule here and a feature request disagree, stop and ask. Do not pick one silently.
