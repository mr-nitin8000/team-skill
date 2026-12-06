# Job: feature

Run the whole loop for one feature, from intake to a pull request into `development`. You are the orchestrator. You manage the process and write no feature code yourself.

Arguments: what to build, as a title or a plain sentence, then an optional design link, then optional flags `--no-screens` and `--critical`. The user may give nothing but the sentence. Never ask for a design link or for the flags. A feature on the critical path, as `rules/project.md` defines it, gets `--critical`.

Before you start, if `.claude/team-skill/project.md` does not exist in the repository, run `jobs/setup.md` and come back. Then read `CONFIG`, `PROJECT_RULES` and `rules/core.md`. Read `rules/branching.md` when you create a branch. Do not read the role files or the other rules files. The agents read those.

## How you work

- **You dispatch, agents do.** Each agent is a fresh subagent given one role file. Use `templates/dispatch.md` for every dispatch. Pass paths, never pasted content. Never pass your own conversation.
- **Agents that do not share files run in parallel.** Send their dispatches in one message. Agents that could touch the same file run one after another.
- **Verifiers never see the builders' reports.** They get the spec and the code.
- **After every agent returns,** check that the commits it names exist with `git log`. Read only the five-line summary at the top of its detail file. Open the rest only when the status is not `DONE` or a gate failed. Then update the tracker.
- **Model per agent.** Pass the model that `config.yml` lists under `models` for that role on every dispatch. `inherit` means the model of this session. Cheap roles run on a small model on purpose.
- **Spend tokens where judgement is needed.** Scripts do the mechanical work: the tracker, the text check, the diff file. Never ask an agent to do what a script does.
- **`NEEDS_CONTEXT`:** answer from the spec or the rules if you can. If not, ask the Tech Lead. If the Tech Lead cannot answer, ask the user one precise question. Then dispatch again with the answer.
- **`BLOCKED`:** change something before trying again: more context, a smaller task, or the Tech Lead's view. Never repeat the same dispatch unchanged.
- **Keep your own messages to the user short.** Say which step finished and what comes next. The tracker holds the detail.

## Where the tracker lives

While a feature is in progress its tracker is in the feature worktree: `.worktrees/<slug>/trackers/<slug>/`. It is committed on the feature branch, so after the merge it is at `trackers/<slug>/` on `development`.

Tracker commands are run with the feature worktree as the working directory. `TRK` below means `node <SKILL_DIR>/scripts/tracker.mjs` and `F` means `trackers/<slug>` inside that worktree. `FEATURE_DIR` in a dispatch is the absolute path of `F`.

To find every feature, look in both places: `trackers/*/data.json` in the main checkout and `.worktrees/*/trackers/*/data.json`. When a slug appears in both, the one updated last is current. A feature is **in progress** when its `step` is anything but `done`.

After every step:

1. `TRK commits F` to record new commits.
2. `TRK set F step=<next step>` and any counts that changed.
3. `TRK event F --agent "<who>" --text "<what happened>"` for each thing worth a line in the log. Write these as plain sentences with no semicolons.
4. Run the unslop pass for that step, as the table in "Unslop pass" says. For most steps it is a script, not an agent.
5. Commit the tracker folder: `docs(tracker): <slug> after <step>`.

## Preflight

1. Parse the arguments. When the text is a long sentence, make a short title of at most six words from it and keep the sentence as the description for the agents. Make the slug from the title: lower case, words joined by hyphens, at most five words, for example "Invoice PDF export" becomes `invoice-pdf-export`. Use it as it comes out. The branch is `feature/<slug>`.
2. Check the repository:
   - It is a git repository.
   - The working tree of the main checkout is clean, leaving out `.claude/team-skill/`. If it is not, stop and list what is uncommitted. Do not stash or discard anything.
   - The `development` branch exists. If it is missing, create it locally from the default branch, as in `jobs/setup.md`, and tell the user. Never push it.
3. If a tracker for this slug exists in either place, stop and suggest `resume`.
4. If there is no design link and no `--no-screens` flag, the Designer decides in step 2 whether the feature needs screens and designs them. Do not ask the user. When the request plainly has no screen, such as an API, a job or an integration, add `--no-screens` yourself and save the Designer dispatch.
5. If another feature is in progress, remember it for the parallel check in step 2.

## Step 1: Intake

1. Make sure `.worktrees/` and `trackers/index.html` are ignored. If neither `.gitignore` nor `.git/info/exclude` lists them, add both lines to `.git/info/exclude` now. Also add them to `.gitignore` on the feature branch in step 3 below, so the rule reaches `development` through the pull request.
2. Get the latest `development`. If the repository has a remote, run `git fetch origin development` and use `origin/development` as the start point. With no remote, use the local `development`.
   `git worktree add .worktrees/<slug> -b feature/<slug> <start point>`
3. In the worktree, install dependencies and run the baseline with the commands in `rules/project.md`, section "Commands". If the baseline fails, stop and report it. In a repository with no code yet there is no baseline. Say so in the log and continue.
4. `TRK init F --title "<title>" --branch feature/<slug> [--design <link>] [--no-screens] [--critical]`
5. Tell the user the full path of the tracker page: `.worktrees/<slug>/trackers/<slug>/index.html`.

## Step 2: Understand

Dispatch in parallel:

- **Design Reader** (`roles/design-reader.md`) with the design link, when there is one.
- **Designer** (`roles/designer.md`) when there is no design link and no `--no-screens`. If it returns `no screens`, run `TRK set F hasScreens=false` and treat the feature as having no screens from here on.
- **Code Scout** (`roles/code-scout.md`) with the title and description. Skip it for a feature with no screens in a repository with fewer source files than `scoutMinFiles` in `config.yml`. The Planner then maps the code itself.

Then:

- If another feature is in progress, dispatch the **Tech Lead** (job 2) with both code maps. If the answer is no, set `"waitingFor=the feature ahead of it"`, tell the user the order, and stop here.
- If the Design Reader's spec has open questions, ask the user all of them in one message and add the answers to the design spec. The Designer does not leave questions. It records its choices for the Tech Lead.

## Step 3: Plan

1. Dispatch the **Planner** (`roles/planner.md`). It marks the feature `small` or `standard` in the spec.
2. For a `standard` feature, dispatch in parallel the **Security Researcher** (job 1, threat model) and the **QA Engineer** (job 1, test plan). For a `small` feature skip both. Ids stay apart: the threat model numbers its cases `S1`, `S2` and so on, the test plan numbers its cases `Q1`, `Q2` and so on. The Planner has already written the abuse cases and the test scenarios into the spec, and both agents still verify the result in step 5.
3. For a `standard` feature, dispatch the **Tech Lead** (job 1, plan check). A `small` feature goes straight to step 4.
   - `CHANGES_NEEDED`: send each numbered change to the author of that document. Spec changes go to the Planner, test plan changes to the QA Engineer, threat model changes to the Security Researcher. Then run the plan check again. After two rounds of changes, ask the user.
   - `APPROVED`: a routine plan. Record `Gate A: routine plan, approved by the Tech Lead`.
   - `APPROVED_NEEDS_USER`: a risky plan. Set `"waitingFor=your plan approval"`. Show the user the goal, the criteria, the risk reason and the path of the spec. Wait. Apply any change they ask for through the Planner.
4. `TRK set F tasks.total=<n> criteria.total=<n> risk=<routine|risky>`.

A feature marked `--critical`, or one the Tech Lead finds touches the critical path, always needs the user's approval.

## Small features

A `small` feature has no screens and touches no risky area. Most of the cost of a feature is in planning and checking, not in writing code, so a small feature runs a shorter loop with five agents. The gates and the rule that a builder never verifies its own work still hold.

| Step | Small feature |
|---|---|
| Understand | Code Scout only above `scoutMinFiles`, as said in step 2 |
| Plan | Planner only. No threat model, no test plan, no plan check. Record `Gate A: small plan, checked at the audit` |
| Build | One Backend Dev. No unslop agent. The script still checks the text |
| Verify | Security Researcher and QA Engineer in parallel. No Code Reviewer |
| Audit | Tech Lead, who also does the plan check and the code review |

Use `smallModels` from `config.yml` for these roles. The Planner runs before the size is known, so give it `smallModels.planner` whenever the feature has no screens and is not marked `--critical`. If it then marks the feature `standard`, the rest of the loop uses `models`. If the Tech Lead, a verifier or a fix finds that the feature touches a risky area after all, switch it to `standard`: set `risk=risky`, ask the user for plan approval and run the missing agents before going on.

## Step 4: Build

A feature with no screens skips items 1, 2 and 4. One Backend Dev dispatch builds everything in the feature worktree.

1. **Contract first.** Dispatch the **Backend Dev** with only the contract task, in the feature worktree. It commits the shared schemas and types.
2. **Sub-worktrees.** From that commit create `feature/<slug>--backend` and `feature/<slug>--frontend`, each in its own worktree under `.worktrees/`.
3. Dispatch in parallel the **Backend Dev** (`roles/backend-dev.md`) and the **Frontend Dev** (`roles/frontend-dev.md`), each with its own worktree. A feature with no screens gets only the Backend Dev and needs no sub-worktrees.
4. When both return `DONE`, merge both sub-branches into the feature branch, remove the sub-worktrees and delete the sub-branches.
5. **Build check** in the feature worktree: build, type check, lint, the whole unit suite. If it fails, send the failure to the owner as a fix and repeat.
6. `TRK set F tasks.done=<n> tests.unit=<n>`.

## Step 5: Verify

1. Write the diff file `F/docs/diff-round-<n>.md`: the commit list, the stat, and `git diff -U10 <base>..HEAD` leaving out `trackers/`.
2. If `rules/project.md` names a sandbox, make sure the test environment runs in it.
3. `TRK set F step=verify gates.review=running gates.security=running gates.qa=running gates.design=running`.
4. Dispatch all four in parallel. A `small` feature gets only the Security Researcher and the QA Engineer, and the review gate is left idle until the audit:
   - **Code Reviewer** (`roles/code-reviewer.md`) with the spec and the diff file
   - **Security Researcher** (job 2)
   - **QA Engineer** (job 2)
   - **Design QA** (`roles/design-qa.md`). Skip for a feature with no screens and leave that gate idle.
5. For a critical-path feature, the QA dispatch also asks for the extra checks that `rules/project.md` lists for the critical path.
6. Record each gate result with `TRK set F gates.<name>=pass|fail`. Record every finding with `TRK finding F ...`. Update `tests.browser`, `tests.security`, `tests.failed` and `criteria.proven`.
7. Run the whole test suite in the feature worktree, including the tests the verifiers committed. A red suite counts as a failed gate for the owner of the failing test.
8. If every gate passed and the suite is green, go to step 6. Otherwise enter the fix loop.

## Fix loop

The limit is `fixRounds` in `config.yml`.

1. Increase the round: `TRK set F step=fix fixRound=<n>`.
2. Write `F/findings/round-<n>.md`: every open finding, grouped by owner, with the verifier's file and the failing test for each. Include all `CRITICAL`, `HIGH` and `MEDIUM` findings. List `LOW` findings at the end as optional.
3. Dispatch the **Fixer** (`roles/fixer.md`) for each owner that has findings. Run them one after another in the feature worktree.
4. A finding marked `Disputed` goes to the **Tech Lead** (job 3). Follow the decision.
5. Run the build check.
6. Mark fixed findings: `TRK fixed F --id <id> --commit <hash>`.
7. Run again only the gates that failed, each with a fresh agent that is given `round-<n>.md`. When only the audit failed, run the gate that owns each failing item. The security gate also runs again, with its whole suite, whenever a fix touched sign-in, access checks or money.
   If a fix touches an area in `riskyAreas` that the approved plan did not, ask the user before the fix is committed.
8. All gates pass: go to step 6. A gate still fails and rounds remain: next round. No rounds remain: stop.

**Stopping.** Write `F/reports/stop-report.md` from `templates/stop-report.md`. `TRK set F step=stopped "waitingFor=your decision"`. Tell the user what still fails, what was tried and the options. Do not start another round.

## Step 6: Audit and pull request

1. `TRK set F step=audit gates.audit=running`.
2. Dispatch the **Tech Lead** (job 4).
3. `AUDIT_FAILED`: treat the failing items as findings and go to the fix loop. It counts as a round.
4. `AUDIT_PASSED`: the pull request is open.
   - Write `F/reports/feature-report.md` from `templates/feature-report.md`.
   - `TRK set F gates.audit=pass "waitingFor=your merge" prUrl=<pull request link>` and add the final log entries.
   - Run the unslop pass in text mode. Commit the tracker folder, and push it when the project has a remote, so the pull request shows it.
   - Rebuild the list of all features from the main checkout: `TRK index trackers --worktrees .worktrees`.
5. Tell the user: the pull request link, the tracker path, and the three report paths. Say plainly that the loop does not merge.

## After the merge

When the user says the pull request is merged, or `resume` finds it merged:

1. Remove the feature's worktrees and local branches. Run `git worktree prune`.
2. `TRK set F step=done waitingFor=` on `development` after pulling, then commit the tracker.
3. **Lessons.** If the same kind of finding appeared in two rounds, or in an earlier feature too, add one line to `trackers/lessons.md` saying what to do differently. Planner and builders read that file at the start of every feature.

## Unslop pass

The pass runs after every step. To keep cost low, text is checked by a script and an agent is used only where judgement is needed.

| After | What runs |
|---|---|
| Intake | Nothing. It produces only the tracker |
| Understand | Script: `node <SKILL_DIR>/scripts/textcheck.mjs F/docs` |
| Plan | Script, on `F/docs` |
| Build | Script on `F/docs`. Then one **unslop agent** (`roles/unslop.md`) in `code` mode for a standard feature, plus `screens` mode when the feature has screens |
| Each fix round | Script on `F/findings`. The unslop agent in `screens` mode only when a screen changed |
| Audit and pull request | Script, on `F/reports` and `F/docs` |

Every agent also runs the text check on its own documents before it returns, so the script here normally finds nothing. If it does report something, fix those lines yourself. They are one-line edits. Dispatch the unslop agent in `text` mode only when a document needs more than that.

The unslop agent's commits are recorded like any other. If it reports something for a person to decide, pass that on to the user at the end of the step.

## What you never do

- Merge into `development`, `staging` or `production`, or deploy anything
- Touch production systems or call a third-party system the project marks as off limits
- Skip a gate, lower a severity or start a round beyond the limit
- Skip git hooks or force push
- Add infrastructure or a dependency outside the approved list without asking
- Let a builder verify its own work
