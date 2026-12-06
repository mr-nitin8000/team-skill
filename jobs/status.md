# Job: status

Show where every feature stands. This job only reads. The one file it writes is the generated list page, which git ignores.

## Steps

1. Find every tracker. Look in both places:
   - `trackers/*/data.json` in the main checkout, for merged features
   - `.worktrees/*/trackers/*/data.json`, for features in progress

   When a slug appears in both, the one updated last is current. If neither place has a tracker, say that no feature has been started and stop.
2. Rebuild the list page from the main checkout:
   ```
   node <SKILL_DIR>/scripts/tracker.mjs index trackers --worktrees .worktrees
   ```
3. Show a table, most recently updated first:

| Feature | Step | Fix round | Gates | Tests | Open findings | Tokens | Waiting for |
|---|---|---|---|---|---|---|---|

   - Gates: a short string such as `review pass, security fail, qa pass, design pass, audit idle`.
   - Tests: `<unit> unit, <browser> browser, <security> security, <failed> failing`.
   - Tokens: the sum of `in` and `out` over `tokens` in `data.json`, shown as `<total> of <budget> (<share>%)`, or `<total>, no budget` when `budget` is 0 or missing. `node <SKILL_DIR>/scripts/tracker.mjs tokens <feature folder>` prints the same line. A feature with no `tokens` shows `none recorded`.
4. Under the table, list what needs the user and where to look:

| Waiting for | Point the user to |
|---|---|
| Your plan approval | `docs/spec.md` and `docs/plan-check.md` in the feature's tracker folder |
| Your merge | The `prUrl` value in `data.json` |
| Your decision, on a stopped feature | `reports/stop-report.md` in the feature's tracker folder |

5. End with the full path of `trackers/index.html`.

Keep the answer short. The tracker pages hold the detail.
