# Job: hotfix

Fix an urgent problem in production through the same gates as a feature.

Argument: a short name in quotes that says what is being fixed, for example `"otp rate limit"`.

Read `rules/branching.md`, section "Hotfix", first.

## Steps

1. Ask the user for what is known: what is wrong, since when, how it shows, and how many users it affects. One message.
2. Make the slug `hotfix-<name>`. Create the worktree from `production`:
   `git worktree add .worktrees/<slug> -b hotfix/<name> production`
3. Start the tracker with `--title "Hotfix: <name>"` and the branch `hotfix/<name>`.
4. Run `jobs/feature.md` from step 2, with these differences:
   - There is usually no design link. Use `--no-screens` unless a screen changes. If one does, the Designer shows only the changed part.
   - The Planner writes the smallest fix that solves the problem and nothing else.
   - The first task is a test that reproduces the problem and fails.
   - The plan always needs the user's approval, because it goes to production.
   - The fix round limit and every gate apply as usual. Urgency does not lower a gate.
5. In step 6 the Tech Lead opens the pull request into `production`, not `development`.
6. After the user merges: the Tech Lead opens pull requests that carry the same commits back into `staging` and `development`.
7. Check the deploy window in `config.yml` for anything on the critical path. If the fix cannot wait for the window, say so and let the user decide.

While the hotfix is in progress, tell the user if there is a safer immediate step that needs no code, such as turning a feature flag off or pausing a job. Steps of that kind for this project are listed in `rules/project.md`. That decision is theirs.
