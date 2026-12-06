# Job: tracker

Open a feature's tracker page, or the page that lists all features.

Argument: an optional feature slug.

## Steps

1. Find the tracker. A feature in progress keeps it at `.worktrees/<slug>/trackers/<slug>/`. A merged feature has it at `trackers/<slug>/` in the main checkout. If neither place has any tracker, say that no feature has been started and stop. If the slug matches nothing, list the slugs that exist.
2. Bring the page up to date:
   - With a slug, for a feature in progress: run this with the feature worktree as the working directory. It writes only when there are new commits.
     ```
     node <SKILL_DIR>/scripts/tracker.mjs commits trackers/<slug>
     ```
   - With a slug, for a merged feature: change nothing. The page is already final.
   - Without a slug: rebuild the list page from the main checkout.
     ```
     node <SKILL_DIR>/scripts/tracker.mjs index trackers --worktrees .worktrees
     ```
3. Open the page in the default browser. On Windows use `start "" "<path>"`. On macOS use `open "<path>"`. On Linux use `xdg-open "<path>"`.
4. Reply with the full path of the page and one line on the feature's current status.
