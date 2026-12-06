# Job: release

Carry a set of finished features from `development` to `staging`, and after the user's approval from `staging` to `production`. A release is cut only when the user runs this command.

Argument: the version, for example `v1.3.0`. With none, ask the Tech Lead to propose the next version from the kind of changes waiting.

Read `rules/branching.md`, section "Release", first. This job has two parts with a wait between them.

## Part 1: to staging

1. Check that no feature tracker shows open `CRITICAL` or `HIGH` findings on anything already merged. If one does, stop and tell the user.
2. Dispatch the **Tech Lead** (`roles/tech-lead.md`, job 5). It:
   - Lists the features on `development` since the last tag, with any migrations
   - Cuts `release/<version>` from `development`
   - Bumps the version and writes the release notes from the feature reports
   - Opens the pull request into `staging`, titled `release: <version>`
3. Write `trackers/_releases/<version>.md`: the features, the migrations, the pull request link, and a checklist for staging verification.
4. Tell the user the pull request link and wait for them to merge it. The loop does not merge.

## Staging verification

After the user confirms the merge and the staging deploy:

1. Dispatch the **QA Engineer** (job 3) to run the `qa:staging` script, the whole suite against staging.
2. Dispatch the **Security Researcher** to run the security suite against staging.
3. If the release touches the critical path: run the extra release checks that `rules/project.md` lists for it. Record the result.
4. A failure is fixed on the release branch through the fix loop of `jobs/feature.md`, then merged to `staging` again by pull request and back to `development`.
5. Tick the checklist in the release file and show it to the user.

## Part 2: to production

Only after the user says to go ahead.

1. Check the deploy window in `config.yml`. A release that touches the critical path goes out only inside it. Outside the window, say when the next one opens and wait.
2. Dispatch the **Tech Lead** to open the pull request from `staging` into `production`. It must carry exactly the commits verified on staging.
3. Tell the user the link. They merge.
4. After the deploy: tag `<version>`, run the read-only smoke tests on production, and record the result in the release file.
5. State the rollback: redeploy the previous tag.

## What this job never does

- Merge any pull request
- Deploy
- Run anything but read-only smoke tests against production
- Add a commit to `staging` or `production` that was not verified on staging
