# Testing rules

Read by the QA Engineer, both Dev agents, the Fixer, the Security Researcher and the Tech Lead.

## Contents

1. Layout
2. Commands
3. Unit tests while building
4. Browser tests
5. Test data and login
6. Reports
7. Flaky tests
8. What may never be done to a test

## 1. Layout

```
tests/
  e2e/<feature>.spec.ts        one file per feature, every test tagged @<feature>
  security/<feature>.sec.<ext>   access matrix, other user's data, rate limits
  api/<feature>.api.ts         for features with no screen
  pages/                       page objects shared by all specs
  fixtures/                    login, seeded data, mocks of third-party systems
trackers/<feature>/reports/<run-id>/   index.html, videos, traces, screenshots
```

Unit tests follow the project's existing test location. Where there is none, put them beside the code they test.

## 2. Commands

The repository exposes these scripts, run with the project's package manager. Create them in the first feature if they do not exist.

| Command | What it runs |
|---|---|
| `qa` | Everything, headed, then opens the report |
| `qa <feature>` | One feature by tag |
| `qa:security` | The security suite |
| `qa:ci` | The same scripts, headless, for the pipeline |
| `qa:staging` | The same scripts against the staging environment |
| `qa:report` | Opens the last report again |

The scripts take the report folder from an environment variable so a feature run writes into `trackers/<feature>/reports/<run-id>/`.

## 3. Unit tests while building

Builders work test first.

1. Write one failing test for the next small behaviour. Run it and see it fail for the right reason.
2. Write the least code that makes it pass.
3. Run the whole file. Clean up while it stays green.

Code written before its test is deleted and written again from the test. A test that passes on its first run proves nothing, so check that it can fail.

Pure business rules such as sizing, risk checks and date maths get table-style tests with edge values. Coverage target for new code is 80 percent of lines, and every acceptance criterion maps to at least one test.

## 4. Browser tests

- Run **headed** in the loop where a display exists. Run headless in CI and unattended runs. Record which was used.
- One spec file per feature. One `test` per acceptance criterion, named as a sentence: `blocks upload when the file is larger than 5 MB`.
- Arrange, act, assert. `beforeEach` signs in and navigates.
- Page objects: one class per page, locators as fields, methods named for what the user does.
- Selector order: test id, then role, then label or unique text. Avoid classes and long paths.
- Wait on a real condition: a URL, an element state or a specific network response. Start the wait before the click that triggers it. Never use a fixed sleep.
- Capture console errors and page errors. Any console error fails the test, except an expected one. Chromium logs its own error for a request a test fails on purpose. A test that forces a failed request may list the exact console message it expects, and only that message is allowed.
- Cover three widths: 390, 768 and 1440.
- For each journey write the happy case, the edge cases such as empty and limit states, and the error cases such as validation and network failure. Do the riskiest journeys first: login, money, orders.

An unattended run must not open the report. The `qa` script opens it, which blocks. Set the report's `open` option to `never`, or pass `--reporter=line` plus `html` with open set to `never`.

Set `testMatch` in the Playwright config so every suffix runs: `*.spec.*`, `*.sec.*` and `*.api.*`. The default does not run `.sec.*` or `.api.*` files. `<ext>` is `tests.ext` in `config.yml`, the extension of the project's own tests. Check with `playwright test --list` that the counts match the files.

Settings worth keeping in the Playwright config:

```ts
fullyParallel: true,
forbidOnly: !!process.env.CI,
retries: process.env.CI ? 2 : 0,
workers: process.env.CI ? 1 : undefined,
use: {
  headless: !!process.env.CI,
  trace: 'on-first-retry',
  screenshot: 'only-on-failure',
  video: 'retain-on-failure',
  actionTimeout: 10_000,
  navigationTimeout: 30_000,
},
reporter: [['html', { open: 'never' }], ['json'], ['junit']],
```

## 5. Test data and login

- Login uses the real flow. One-time codes come from a test-only provider that exists only in the test environment. The application has no bypass switch.
- Tests that touch third-party systems run in the sandbox named in `rules/project.md`. No test can reach a real one.
- Each spec seeds what it needs and cleans up after itself. Tests do not depend on each other's data or order.
- Never run a destructive or financial flow against production. Production gets read-only smoke tests.

## 6. Reports

Every run ends with a report in `trackers/<feature>/reports/<run-id>/`. It holds:

- Pass or fail for each acceptance criterion, with the test that proves it
- Totals: passed, failed, flaky, skipped, duration
- For each failure: `file:line`, the error, the screenshot, video and trace, and steps to reproduce
- Console errors and failed network calls
- Screens at the three widths
- Security and accessibility results
- What changed since the previous run

After the run, add the result to the tracker through `scripts/tracker.mjs`.

## 7. Flaky tests

A test that sometimes fails is a bug in the test or the app. Repeat it ten times to confirm. Find the cause, which is usually a race, network timing or an animation. Do not add retries to hide it. If it cannot be fixed in this round, mark it `fixme` with a reason and report it as a concern.

## 8. What may never be done to a test

- Weaken or delete an assertion to get a pass
- Change the expected value to match wrong behaviour
- Skip a failing test without reporting it
- Edit application code from the QA role

A test changes only when the spec changes. If a test seems wrong, report it to the Tech Lead with the spec line it contradicts.

## 9. Output and screenshots

- Run tests with a quiet or dot reporter, for example `--reporter=dot` or `--reporter=line`. Only failing test names and the first error lines of each enter an agent's context, at most `output.maxLines` in `config.yml`. The full output goes to a file.
- Read the json failure summary. Never read a Playwright trace or HTML report whole.
- Images are costly. Capture failures, plus one shot per breakpoint per screen. Downscale: viewport width at most `screenshots.maxWidth` in `config.yml` (1280 desktop, 390 phone), jpeg at `screenshots.jpegQuality` (70) for review shots. Never put a passing screenshot into your context. Pass its file path only.
