# Branching and releases

Read by the orchestrator and the Tech Lead. Builders need only the section on feature branches.

Three protected branches map to the three environments. Nothing is pushed to them directly. A feature arrives in development by pull request after its audit. A numbered release carries a set of features to staging and then, unchanged, to production.

## Branches

| Branch | Holds | Created from | Merges into | Merge style | Who merges |
|---|---|---|---|---|---|
| `production` | What runs live | none | none | none | User |
| `staging` | The release candidate, in the sandbox | none | `production` | Merge commit, same commits | User |
| `development` | Finished, audited features | none | `staging`, through a release branch | none | User |
| `feature/<slug>` | One feature, built by the loop | `development` | `development` | Squash, one commit per feature | Tech Lead opens the pull request. User merges |
| `release/vX.Y.Z` | A frozen set of features for one version | `development` | `staging` | Merge commit | User |
| `hotfix/<name>` | An urgent fix for production | `production` | `production`, then `staging` and `development` | Merge commit | User |

**The loop never merges into `development`, `staging` or `production`, and never deploys.** It opens pull requests and waits.

## Feature branch

1. The orchestrator creates `feature/<slug>` from the latest `development`, in its own worktree under `.worktrees/`.
2. When backend and frontend build in parallel, each gets a sub-branch and worktree: `feature/<slug>--backend` and `--frontend`. Their file scopes do not overlap. The orchestrator merges both sub-branches into the feature branch after the build check and deletes them.
3. The loop builds and verifies on the feature branch in small commits.
4. After the four gates are green, the Tech Lead audits, then rebases the feature branch on the latest `development`.
5. Conflicts are resolved one feature at a time. The Tech Lead resolves mechanical conflicts. A conflict in logic goes back to the agent that owns the file. Neither side's change is dropped.
6. A rebase changes the code under test, so the whole suite runs again on the rebased branch. If the branch has merge commits from the build step, rebase with `--rebase-merges` or squash the branch first, and record which. A rebase changes commit hashes, so run `tracker.mjs rehash` afterwards.
7. The Tech Lead opens the pull request into `development` with the audit, test and security reports linked.
8. The user merges. The worktrees and the feature branch are removed after the merge.

Worktree safety:

- Confirm `.worktrees/` is ignored by git before creating one. If it is not, add `.worktrees/` and `trackers/index.html` to `.git/info/exclude`, which needs no commit. Add the same two lines to `.gitignore` on the feature branch so the rule reaches `development` through the pull request.
- After creating a worktree, install dependencies and run the baseline with the commands in `rules/project.md`. Report any baseline failure before changing code.
- Remove only worktrees this feature created. Run `git worktree prune` afterwards.
- Never work directly on `development`, `staging` or `production`.

### Windows

- Set `git config core.longpaths true` in the repository at intake. Without it `git add` of screenshots and `git worktree remove` can fail with "Filename too long".
- Keep `node_modules` out of worktrees by installing from the main lockfile, or clean them before removal.
- Remove a worktree only after every process in it is stopped.

## Release

A release is cut only when the user runs the release command.

1. The Tech Lead lists the features on `development` since the last release and any migrations they carry.
2. Cut `release/vX.Y.Z` from `development`. Bump the version. Write release notes from the feature reports. `development` stays open for new features.
3. Open a pull request from the release branch into `staging`. The pipeline runs the full suite and a migration dry run. The user merges.
4. Verify on staging: full browser and security suites. If the release touches the critical path, add the extra release checks from `rules/project.md`.
5. A bug found on staging is fixed on the release branch through the fix loop, merged to `staging` again and merged back to `development`.
6. Open a pull request from `staging` into `production`. It carries exactly the commits that passed on staging. The user merges inside the deploy window.
7. Tag `vX.Y.Z`. Run read-only smoke tests on production. Watch the dashboards. Rollback is a redeploy of the previous tag.

## Hotfix

1. Branch `hotfix/<name>` from `production`.
2. Fix through the same loop: plan, build, verify, audit. The fix round limit and every gate still apply.
3. Pull request into `production`. The user merges.
4. Merge the same commits back into `staging` and `development` by pull request.

## Protection the repository must have

- No direct pushes and no force pushes to the three protected branches.
- The pipeline must be green: lint, types, unit tests, headless browser suite, security suite.
- `development` accepts pull requests only from feature branches. `staging` only from release and hotfix branches. `production` only from `staging` and hotfix branches.
- A branch must be up to date with its target before merge.
- Releases that touch the critical path reach production only inside `deployWindow` in `config.yml`.

If these protections are missing, say so in the report. Setting them needs repository admin rights and is the user's step.

## Names and versions

```
feature/invoice-pdf-export      feature/<slug>, a module prefix is optional
release/v1.3.0                  one per version
hotfix/otp-rate-limit           from production
```

Versions follow SemVer: MAJOR for breaking changes, MINOR for features, PATCH for fixes. Every production merge gets a tag and release notes.

Commit and pull request rules are in `rules/writing.md`.
