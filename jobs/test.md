# Job: test

Run the reusable tests in a visible browser and produce the report.

Argument: an optional feature slug. With none, run everything.

Read `rules/testing.md` first.

## Steps

1. Make sure the test environment is running, in the sandbox that `rules/project.md` names if there is one. Start it with the project's dev command if it is not.
2. Choose where the report goes:
   - With a slug: `trackers/<slug>/reports/<run-id>/`
   - Without: `trackers/_all/reports/<run-id>/`

   The run id is the date and time, for example `2026-12-05-1430`.
3. Run headed:
   - With a slug: the `qa` script with the slug, for example `npm run qa -- <slug>`
   - Without: the `qa` script

   Add the `qa:security` script when the user asks for the security suite too.
4. Read the result. Report totals: passed, failed, flaky, skipped, duration.
5. For each failure give the test's `file:line`, the error in one line, and the paths of the screenshot, video and trace.
6. With a slug, update the tracker:
   ```
   node <SKILL_DIR>/scripts/tracker.mjs set trackers/<slug> tests.browser=<n> tests.failed=<n>
   node <SKILL_DIR>/scripts/tracker.mjs event trackers/<slug> --agent "QA Engineer" --text "<n> of <m> browser tests pass. Report saved"
   ```
7. Open the report and reply with its full path.

Do not fix failing tests or application code in this job. To act on failures, the user runs `resume` for that feature or starts a hotfix.

If the `qa` scripts do not exist yet, say so. They are created by the first feature that adds tests.
