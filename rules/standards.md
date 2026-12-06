# Code standards

Read by the Planner, both Dev agents, the Fixer, the Code Reviewer and the Tech Lead. The linter enforces what a machine can check. The Code Reviewer and the Tech Lead check the rest.

A name should say what a thing is without a comment.

## Contents

1. Naming
2. Reuse: frontend layers
3. Reuse: backend and shared code
4. Patterns
5. When to make something generic
6. Function and component rules
7. Simplest solution first
8. Industry standards followed

## 1. Naming

| Thing | Rule | Good | Avoid |
|---|---|---|---|
| Variables | camelCase, full words, says what it holds | `clientMultiplier` | `cm`, `data2`, `temp` |
| Booleans | Start with is, has, can or should | `isAccountVerified` | `connected`, `flag` |
| Functions | Verb then noun, one job | `calculateOrderQuantity()` | `process()`, `doStuff()` |
| Event handlers | `handle…` inside a component, `on…` as a prop | `handleSubmit`, `onRowSelect` | `click1`, `submitFn` |
| Components, types | PascalCase nouns | `ClientStatusBadge`, `OrderIntent` | `clientbadge`, `IOrder` |
| Hooks | `use` prefix, named for what they return | `useLiveStream()` | `liveHook()` |
| Constants | UPPER_SNAKE_CASE with the unit in the name | `OTP_EXPIRY_SECONDS` | `300`, `timeout` |
| Quantities | Unit is part of the name | `timeoutMs`, `quantityLots` | `timeout`, `qty` |
| Files, folders | kebab-case, suffix shows the role | `risk-limits.service.ts` | `RiskLimits.ts`, `utils2.ts` |
| Database | snake_case, plural tables, `_at` for times, `_id` for keys | `payment_methods.token_expires_at` | `PaymentMethod.expiry` |
| Python | snake_case functions, PascalCase classes, type hints | `on_candle()`, `SignalLeg` | `onCandle()` |
| Events | dot.separated, lower case, past tense | `settings.limits.changed` | `UpdateLimits` |
| Environment | UPPER_SNAKE_CASE with a service prefix | `CORE_API_DATABASE_URL` | `dbUrl` |
| Tests | A sentence: what should happen and when | `blocks entry when daily loss is hit` | `test 3` |

No single-letter names outside a short loop index. No abbreviations that a new team member would have to ask about.

## 2. Reuse: frontend layers

Imports point one way. A layer may import from layers above it in this list, never from below.

```
apps/web/
  components/ui/        1 primitives: Button, Input, Dialog
  components/shared/    2 generic: DataTable, FormField, StatusBadge,
                          ConfirmDialog, EmptyState, AsyncButton, LiveValue,
                          ChartCard, LineChart, BarChart, PieChart, StatTile, Meter
  features/<feature>/   3 components, hooks, actions, schemas
  app/                  4 routes: wiring only, no logic
```

- Shared components take data and callbacks as props and use generic types. They know nothing about clients, orders or strategies.
- Shared code never imports a feature.
- Colours, spacing, type and motion come from tokens. Brand name and contact details come from settings.
- Variants are declared once, as `variant` and `size`, not as a pile of boolean props.
- Every shared component ships every state listed in `rules/ui.md`.

## 3. Reuse: backend and shared code

This layout is an example. The project's own layout in `PROJECT_RULES` wins. Without a shared package or zod, use what the project has.

```
packages/shared/
  schemas/      zod schemas: one source for client and server
  types/        inferred from schemas, plus event types
  result.ts     Result<T, E>: every action returns it
  errors.ts     typed error codes and user-safe messages
  money.ts      numeric money helpers, never floats
```

- `createAction` wraps every server action: validate, authorize, step-up check, run, audit. An action supplies only what differs.
- One scoped repository helper adds the owner filter to every query, so a missing access check cannot be forgotten.
- `paginate<T>()` returns the same page shape everywhere. `DataTable` reads it directly.
- Business rules such as sizing and risk checks are pure functions: same input, same output, no I/O.
- Payment, SMS, email and other providers each sit behind one interface. A new provider is a new adapter and nothing else changes.
- Core API layering: controller, then service for business rules, then repository for data access only.

## 4. Patterns

A generic component:

```tsx
// components/shared/data-table.tsx: knows nothing about clients
type DataTableProps<TRow> = {
  rows: TRow[];
  columns: ColumnDef<TRow>[];
  getRowId: (row: TRow) => string;
  isLoading?: boolean;
  emptyState?: ReactNode;
  onRowSelect?: (row: TRow) => void;
};

// features/clients/components/client-table.tsx: supplies columns only
<DataTable rows={clients} columns={clientColumns} getRowId={(client) => client.id} />
```

A generic function:

```ts
// every server action passes through the same five steps
export const grantSubscriptionAction = createAction({
  schema: grantSubscriptionSchema,     // 1 validate
  permission: "subscription.grant",    // 2 authorize and scope
  requiresStepUp: false,               // 3 fresh one-time code if true
  handler: ({ input, actor }) =>       // 4 the work
    subscriptionService.grant(input, actor),
  audit: "subscription.granted",       // 5 audit entry
});
```

These are sketches of the shape. The first feature that needs them fixes the final names.

## 5. When to make something generic

1. **Look first.** Read the Code Scout's list of shared components and helpers. Extend an existing one before adding a new one.
2. **Generic from the start when the shape is obvious.** Tables, form fields, dialogs, badges, pagination, formatting, validation and API wrappers are always shared.
3. **Otherwise, promote on second use.** Feature-specific code stays in its feature. When a second feature needs it, move it to shared and remove its feature-specific parts.
4. **No copy and paste.** Duplicated logic becomes one shared function.

Do not build an abstraction for a single use, a factory for one product, or a setting for a value that never changes.

## 6. Function and component rules

- One job each. Aim for functions under 40 lines and components under 200. Review flags functions over 50 lines, files over 800 lines and nesting deeper than 4 levels.
- At most three parameters. More become one named object. No boolean flag that switches behaviour. Write two functions.
- No magic values. Numbers and strings with meaning are named constants or settings.
- Strict types. TypeScript strict mode, no `any`, explicit parameter and return types on exported functions, exhaustive switches. Python has type hints throughout.
- Typed errors. Functions return a `Result` or throw a typed error with a code. Never swallow an error. Users see a safe message and the detail goes to the log.
- Early returns over nesting.
- Do not mutate inputs. Copy, then change.
- Independent async calls run together, not one after another. Never call a paid or slow service inside a loop.
- Select the columns you need. Lists are paginated. Batch database writes.
- Comments say why. The name says what.
- No leftover debug logging, no commented-out code, no TODO without a tracker reference.

## 7. Simplest solution first

Before writing new code, stop at the first step that holds:

1. Does this need to exist at all?
2. Is it already in this codebase?
3. Does the standard library do it?
4. Does the platform do it natively, such as an HTML input type, a CSS feature or a database constraint?
5. Does an installed dependency do it?
6. Can it be one line?
7. Then write the least new code that works.

A new dependency needs a reason a few lines of code cannot meet, and it must be on the approved list or approved by the user.

Never cut these to keep things simple: validation at trust boundaries, error handling that prevents data loss, security, accessibility basics, and anything the spec asks for.

If you take a deliberate shortcut, leave one comment naming its limit and what to do when the limit is reached.

## 8. Industry standards followed

| Standard | Covers | Enforced by |
|---|---|---|
| TypeScript strict, ESLint, Prettier | Types, naming rules, import order, formatting | Build check, pre-commit hook, pipeline |
| PEP 8, type hints, Ruff | Python services | Build check, pipeline |
| Conventional Commits, SemVer | Commit messages, versions, release notes | Commit hook, Tech Lead |
| SOLID, DRY, KISS, YAGNI | Design of modules, functions and components | Code Reviewer, Tech Lead |
| OWASP ASVS and Top 10 | Authentication, access control, input, secrets | Security Researcher |
| WCAG 2.2 AA | Keyboard use, focus, contrast, labels | QA Engineer, Design QA |
| REST conventions, OpenAPI | Resource names, status codes, contracts | Planner, Code Reviewer |
| Twelve-factor configuration | Settings and secrets from the environment | Security Researcher, pipeline |
| Test pyramid | Many unit tests, fewer integration tests, focused browser tests | QA Engineer, Tech Lead |
