# Job: feature

Run the whole loop for one feature, from intake to a pull request into `development`. You are the orchestrator. You manage the process and write no feature code yourself.

Arguments: what to build, as a title or a plain sentence, then an optional design link, then optional flags `--no-screens`, `--critical` and `--speed full|lean|small|tiny`. A tiny change is run by `jobs/tiny.md`, not by this file. The user may give nothing but the sentence. Never ask for a design link or for the flags. A feature on the critical path, as `rules/project.md` defines it, gets `--critical`.

Before you start, if `.claude/team-skill/project.md` does not exist in the repository, run `jobs/setup.md` and come back. Then read `CONFIG`, `PROJECT_RULES` and `rules/core.md`. Read `rules/branching.md` when you create a branch. Do not read the role files or the other rules files. The agents read those.

## How you work

- **You dispatch, agents do.** Each agent is a fresh subagent given one role file. Use `templates/dispatch.md` for every dispatch. Never pass your own conversation.
- **Same order every time.** A dispatch has a shared prefix first, identical byte for byte for every agent, and the task last. See "Fixed order" in `templates/dispatch.md`. The provider caches the prefix, so a prefix that drifts costs full price.
- **Pass by path, not by paste.** The spec, plan, threat model, test plan and findings are files in `F/docs` and `F/findings`. A dispatch names the file and the section the agent needs, for example `spec.md` section "Contract" for a backend task, or `findings/round-2.md` section "frontend-dev" for a fixer. The agent reads that section and no more. You read only the summary at the top of each file.
- **Agents that do not share files run in parallel.** Send their dispatches in one message. Agents that could touch the same file run one after another.
- **Verifiers never see the builders' reports.** They get the spec and the code.
- **After every agent returns,** check that the commits it names exist with `git log`. Read only the five-line summary at the top of its detail file. Open the rest only when the status is not `DONE` or a gate failed. Record the tokens it used (see "Token budget"). Then update the tracker.
- **Agent type.** Use the lean `team-skill-<role>` agent when the host lists it, as "Lean agent definitions" in `SKILL.md` says.
- **Model per agent.** Pass the model that `config.yml` lists under `models` for that role on every dispatch, with `smallModels` or `leanModels` on top for a small or lean feature. `inherit` means the model of this session. The host may ignore the model hint. If the host reports which model an agent ran on, record it. If it does not, write `model: unknown` in the note of `TRK tokens`. Cheap roles run on a small model on purpose. Mechanical work that still needs an agent, such as fixing text check lines or rerunning a gate the cache says is stale, uses the `mechanical` model.
- **Spend tokens where judgement is needed.** Scripts do the mechanical work: the tracker, the text check, the diff file. Never ask an agent to do what a script does. Gates that are mechanical use the gate result cache in `rules/core.md`: an unchanged tree is not checked twice. The browser suite result is cached only for an identical tree and never after any code change. The cache never stands in for the security suite, code review, the design check of a changed screen or the audit.
- **`NEEDS_CONTEXT`:** answer from the spec or the rules if you can. If not, ask the Tech Lead. If the Tech Lead cannot answer, ask the user one precise question. Then dispatch again with the answer.
- **`BLOCKED`:** change something before trying again: more context, a smaller task, or the Tech Lead's view. Never repeat the same dispatch unchanged.
- **Keep your own messages to the user short.** Say which step finished and what comes next. The tracker holds the detail.

## The route

You are not bound to a fixed line of agents. Your goal is a correct feature at the lowest cost and in the shortest time, in that order: correct first, then cheap, then fast. `speed` is only your starting point. With `orchestrator.route: adaptive` in `CONFIG`, you decide for every agent in every step: **run** it, **merge** its job into another dispatch, do a mechanical job **yourself** or by script, or **skip** it. `fixed` turns this section off and the steps run as written.

1. After preflight, write `F/docs/route.md`: one line per agent with run, merge into whom, self or skip, and the reason in a few words. Update it when the facts change.
2. Skip what adds nothing here. Examples: no Code Scout when you already know the files, no Designer when existing screens show the pattern, no threat model for a change with no input, data or access, no QA browser run for a change no user can reach, one builder instead of two when one owner can do it.
3. Merge when one agent can hold both jobs without checking its own work. Split a builder in two only when they can run in parallel and that saves real time.
4. Before a dispatch, ask what would go wrong without it. If you cannot name anything, do not send it. If you are unsure, send it.
5. Pick the model by the cost of a mistake, not by habit. Lowering a model below `config.yml` is allowed for mechanical and search work only.
6. Run in parallel everything that shares no file.

### The floor

After the build, before any verifier, run `node <SKILL_DIR>/scripts/routecheck.mjs <worktree> --base <base>`. A check it marks `REQUIRED` runs, with an agent that did not build the code. You may not argue it away. Run it again after every fix round.

- Cheap checks always run.
- The Tech Lead audit always runs. It is the independent reader of the diff when no Code Reviewer ran.
- Exit 3 means a risky area changed: go to `full`, skip nothing, ask the user for plan approval. The same holds for `--critical` and for any area in `riskyAreas` that you see and the script does not.
- Gate A for risky plans, the fix round limit, the token budget and the merge rule are not part of the route. They never change.
- A check you left out is recorded as `TRK set F gates.<name>=skipped`, with its reason in `route.md` and one `TRK event`. Never record it as `pass`. The pull request lists every skipped check and why.
- When the Tech Lead asks for a skipped check at the audit, run it. This is not a fix round.

## When an agent dies

A subagent can stop on an API error or a usage limit. Record the stop in the tracker with `TRK event`. Then either resume the same role from its own transcript, or start that role again from its dispatch file. Never mark its gate passed. A gate passes only on a finished verdict.

## Where the tracker lives

While a feature is in progress its tracker is in the feature worktree: `.worktrees/<slug>/trackers/<slug>/`. It is committed on the feature branch, so after the merge it is at `trackers/<slug>/` on `development`.

Tracker commands are run with the feature worktree as the working directory. `TRK` below means `node <SKILL_DIR>/scripts/tracker.mjs` and `F` means `trackers/<slug>` inside that worktree. `FEATURE_DIR` in a dispatch is the absolute path of `F`.

A sub-worktree, such as `--backend` or `--frontend`, has the same `FEATURE_DIR`. Reports and tracker files are always written to the feature worktree's `trackers/<slug>/` folder by absolute path, never into a sub-worktree. In this file `F/docs` means `trackers/<slug>/docs`, the feature's documents. It is not the repository's own `docs/` folder.

Every dispatch gives absolute paths to `PROJECT_RULES` and `CONFIG`. They live in the main checkout and are not committed, so a worktree does not have them.

To find every feature, look in both places: `trackers/*/data.json` in the main checkout and `.worktrees/*/trackers/*/data.json`. When a slug appears in both, the one updated last is current. A feature is **in progress** when its `step` is anything but `done`.

After every step:

1. `TRK commits F` to record new commits.
2. `TRK set F step=<next step>` and any counts that changed. Run `TRK tokens F` and follow "Token budget".
3. `TRK event F --agent "<who>" --text "<what happened>"` for each thing worth a line in the log. Write these as plain sentences with no semicolons.
4. Run the unslop pass for that step, as the table in "Unslop pass" says. For most steps it is a script, not an agent.
5. Commit the tracker folder: `docs(tracker): <slug> after <step>`.

## Preflight

1. Parse the arguments. When the text is a long sentence, make a short title of at most six words from it and keep the sentence as the description for the agents. Make the slug from the title: lower case, words joined by hyphens, at most five words, for example "Invoice PDF export" becomes `invoice-pdf-export`. Use it as it comes out. The branch is `feature/<slug>`. A module prefix, as in `feature/<module>-<slug>`, is optional.
2. Check the repository:
   - It is a git repository.
   - The working tree of the main checkout is clean, leaving out `.claude/team-skill/`. If it is not, stop and list what is uncommitted. Do not stash or discard anything.
   - The `development` branch exists. If it is missing, create it locally from the default branch, as in `jobs/setup.md`, and tell the user. Never push it.
3. If a tracker for this slug exists in either place, stop and suggest `resume`.
4. **Choose the speed**, as in "Choosing the speed" below. Record it right after `TRK init` in step 1.
5. If there is no design link and no `--no-screens` flag, the Designer decides in step 2 whether the feature needs screens and designs them. Do not ask the user. When the request plainly has no screen, such as an API, a job or an integration, add `--no-screens` yourself and save the Designer dispatch.
6. **Preflight overlap check, before any agent is dispatched.** Run `node <SKILL_DIR>/scripts/overlap.mjs <repo> --files <files the request likely touches>`. Find the likely files with a search for the names in the request. It lists the features in progress and their changed files and exits 3 on overlap. If no feature is in progress, or it exits 0, there is no parallel check: skip the Tech Lead in step 2. If the files are unknown and a feature is in progress, keep the Tech Lead parallel check for step 2. On exit 3, stop and ask the user before the Designer, Design Reader or Code Scout run. Set `"waitingFor=your decision on the overlap"`. Go on only when the user says to run in parallel or to wait.

## Step 1: Intake

1. Make sure `.worktrees/` and `trackers/index.html` are ignored. If neither `.gitignore` nor `.git/info/exclude` lists them, add both lines to `.git/info/exclude` now. Also add them to `.gitignore` on the feature branch in step 3 below, so the rule reaches `development` through the pull request.
2. Get the latest `development`. Run `git remote`. If it lists a remote, run `git fetch origin development` and use `origin/development` as the start point. If it lists none, skip the fetch without a message and use the local `development`.
   `git worktree add .worktrees/<slug> -b feature/<slug> <start point>`
3. On Windows run `git config core.longpaths true` in the repository. In the worktree, install dependencies from the main lockfile and run the baseline with the commands in `rules/project.md`, section "Commands". Use the scripts that exist. Mark a missing script as `none` and skip it without failing. If there is no build script, record `no build script` in the tracker. Save each passing baseline command in the gate cache (`rules/core.md`), so the first build check does not repeat it on an unchanged tree. If a baseline that exists fails, stop and report it. In a repository with no code yet there is no baseline. Say so in the log and continue.
4. **Test tooling.** Install the test tooling the plan needs, such as Playwright and its browser, once, here. Commit the lockfile and the generated config as a `chore` commit. This tooling counts as approved. Any other new dependency needs a Tech Lead decision. If `npm install` made files such as `package-lock.json`, commit them in the same `chore` commit.
5. `TRK init F --title "<title>" --branch feature/<slug> [--design <link>] [--no-screens] [--critical]`
6. `TRK set F speed=<full|lean|small> budget=<budget.tokens from CONFIG>`. Make `CACHE_DIR` (`.claude/team-skill/cache/`) if it is missing.
7. Tell the user the full path of the tracker page: `.worktrees/<slug>/trackers/<slug>/index.html`.

## Step 2: Understand

Dispatch in parallel:

- **Design Reader** (`roles/design-reader.md`) with the design link, when there is one.
- **Designer** (`roles/designer.md`) when there is no design link and no `--no-screens`, and the speed is not `lean`. A lean feature uses the existing design and tokens and never gets a Designer. If it returns `no screens`, run `TRK set F hasScreens=false` and treat the feature as having no screens from here on.
- **Code Scout** (`roles/code-scout.md`) with the title and description. Skip it, with or without screens, in a repository with fewer source files than `scoutMinFiles` in `config.yml`. Count with `git ls-files` and leave out lockfiles, assets and generated files. The orchestrator then reads the relevant files itself and writes a short map to `CACHE_DIR/map.md`. The Scout keeps the repository map in `CACHE_DIR/map.md` with the git hash it describes. On a later feature, if the hash is the same it scans nothing, and if it differs it re-scans only `git diff --name-only <cached hash> HEAD`. `CACHE_DIR` is not committed.

Then:

- Only if step 0 item 6 could not compare files and another feature is in progress, or the user chose to run in parallel despite an overlap, dispatch the **Tech Lead** (job 2) with both code maps. If the answer is no, set `"waitingFor=the feature ahead of it"`, tell the user the order, and stop here.
- **Direction approval.** If the Designer returns `DECISION: direction`, show the user the five lines in `F/design/direction.md` and the path of the one screenshot, and ask: keep this direction, or what should change. Set `"waitingFor=your design direction"`. Then dispatch the Designer again with `Direction approved` or the changes as a decision, and clear `waitingFor`. In an unattended run do not wait: dispatch with `Unattended` in the first place, or with `Direction approved` after a return, and record the chosen direction with `TRK event` and in `reports/questions-for-user.md`. `design.askDirection: false` in `CONFIG` turns the wait off. Record the choice in the log either way.
- If the Design Reader's spec has open questions, ask the user all of them in one message and add the answers to the design spec. In an unattended run follow "When the user cannot be asked" in `rules/core-min.md`. The Designer does not leave questions. It records its choices for the Tech Lead.

## Mockup check

A `full` feature whose screens the Designer made gets an independent check before planning. Lean features have no Designer and rely on the slop check and the Lean Verifier. A feature with a user design link has no mockup check.

1. Dispatch **Design QA** (`roles/design-qa.md`) with `Job: mockup`, on `models.design-qa` and never below `sonnet`. Give it only `F/design/direction.md`, `F/design/`, its `shots/` and `rules/slop-signs.md`. Never the design spec or anything the Designer said.
2. `GATE: mockup FAIL`: dispatch the Designer with `F/findings/mockup-check-<n>.md`, then check again with a fresh agent. At most two fix rounds. These do not count against `fixRounds`.
3. Still failing after two: show the user the open findings and the screenshots and ask. In an unattended run record them in `reports/questions-for-user.md`, give the file to the Tech Lead as an input of the plan check and keep going. They are never marked as passed.

Go on to step 3 only after this.

## Step 3: Plan

1. Dispatch the **Planner** (`roles/planner.md`). It marks the speed `small`, `lean` or `full` in the spec.
2. **Fold the test plan.** If the spec has fewer acceptance criteria than `testPlanFoldMaxCriteria` in `config.yml`, the Planner writes the test cases as a "Test cases" section in `spec.md` and there is no separate QA test-plan dispatch. The Security Researcher adds its `S` cases to that section. The plan check runs once, on the spec. Otherwise:

   For a `full` feature, the order is fixed: the **Security Researcher** (job 1, threat model) first, after the Planner has returned, because it reads the spec. When it returns, the **QA Engineer** (job 1, test plan, from `templates/test-plan.md`), because the test plan maps the `S` cases from the threat model. Never run them in parallel and never start the test plan first, or the plan is checked and reworked twice. For a `small` or `lean` feature skip both. Ids stay apart: the threat model numbers its cases `S1`, `S2` and so on, the test plan numbers its cases `Q1`, `Q2` and so on. The Planner has already written the abuse cases and the test scenarios into the spec, and both agents still verify the result in step 5.
3. For a `full` feature, dispatch the **Tech Lead** (job 1, plan check, written from `templates/plan-check.md`) only now, after both the threat model and the test plan exist, so the plan is checked once. A `small` or `lean` feature goes straight to step 4.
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

Use `smallModels` from `config.yml` for these roles. The Planner runs before the size is known, so give it `smallModels.planner` whenever the feature has no screens and is not marked `--critical`. If it then marks the feature `full`, the rest of the loop uses `models`. If the Tech Lead, a verifier or a fix finds that the feature touches a risky area after all, switch it to `full`: set `risk=risky`, ask the user for plan approval and run the missing agents before going on.

## Choosing the speed

The speed is the starting route, and "The route" above adjusts it. Between `full`, `lean` and `small` it never decides whether a gate runs. Review, security, QA, design and the audit all happen at those speeds, merged into fewer agents at `lean` and `small`. `tiny` is the exception and has its own file, `jobs/tiny.md`. The limits are under `speed` in `config.yml`.

1. If the user gave `--speed`, or `speed.mode` in `CONFIG` is not `auto`, use that. A risky area still forces `full`. When that value is `tiny`, follow `jobs/tiny.md`.
2. Otherwise, in preflight, pick a provisional speed from the request. A plain colour, spacing, font, label, copy or icon change is `tiny` (follow `jobs/tiny.md`), unless the run came here from there:
   - `--critical`, or a request that names an area in `riskyAreas`: `full`.
   - No screens and plainly small, such as one endpoint or one job: `small`.
   - A change to one existing screen with no new data, such as a text, a color, a spacing fix, one component or one screen tweak: `lean`.
   - Anything else, and any doubt: `full`.
3. The Planner confirms it in the spec with the limits in `speed.small` or `speed.lean`: files to touch, changed lines estimated, screens, new dependency, API or schema change. Over a limit, the speed goes up to `full`. Record the confirmed speed with `TRK set F speed=<speed>`.
4. Speed only goes up. If the Tech Lead, a verifier or a fix finds a risky area, a second screen, a new API, a schema change or a new dependency, switch to `full`: set `risk=risky` when it is a risky area, ask the user for plan approval, and run the agents that were left out before going on.

## Lean features

A lean feature is a small change to an existing screen: a text, a color, a spacing fix, one component, one screen tweak, with no risky area. It uses the design and tokens the project already has, so most of the cost of a full run, the Designer, the threat model, the test plan, the plan check and three verifiers, is not needed. The gates stay. They are merged.

| Step | Lean feature |
|---|---|
| Understand | No Designer. Design Reader only when the user gave a design link. Code Scout only above `scoutMinFiles`, from the cached map |
| Plan | Planner only, on `leanModels.planner`. A short spec with the goal, the criteria, the abuse cases as `S` criteria, the one screen and the files. No threat model, no test plan, no plan check. Record `Gate A: lean plan, checked at the audit` |
| Build | One small Frontend Dev dispatch in the feature worktree, with the existing design and tokens. No contract task, no Backend Dev, no sub-worktrees. Text check and slop check by script. One unslop agent in `screens` mode |
| Verify | In parallel: the **Lean Verifier** (`roles/lean-verifier.md`), one agent that does the code review, the accessibility check and the design check and sets `gates.review` and `gates.design`. The **Security Researcher**, quick pass (job 2, lean). The **QA Engineer**, affected tests only (job 2, lean) |
| Audit | Tech Lead: plan check, code check, audit, rebase and pull request, as for a small feature |

The fix loop is the same as for any speed. The Security quick pass and the Lean Verifier return `DONE_WITH_CONCERNS` when they find the change is not lean, and step 4 of "Choosing the speed" applies.

## Step 4: Build

A lean feature skips items 1 to 4 and uses one Frontend Dev dispatch in the feature worktree. A feature with no screens skips items 1, 2 and 4. One Backend Dev dispatch builds everything in the feature worktree. Parallel agents follow "Parallel agents and processes" in `rules/core.md`: own worktree, own `QA_PORT`, no shared stores.

**When to split.** Items 1 to 4 apply only when the feature has shared types, which means a contract, or two independent owners that can build at the same time against it. Otherwise dispatch the Backend Dev, then the Frontend Dev, one after the other in the feature worktree, with no contract-only task and no sub-worktrees, and go on to item 5.

1. **Contract first.** Dispatch the **Backend Dev** with only the contract task, in the feature worktree. It commits the shared schemas and types.
2. **Sub-worktrees.** From that commit create `feature/<slug>--backend` and `feature/<slug>--frontend`, each in its own worktree under `.worktrees/`.
3. Dispatch in parallel the **Backend Dev** (`roles/backend-dev.md`) and the **Frontend Dev** (`roles/frontend-dev.md`), each with its own worktree. A feature with no screens gets only the Backend Dev and needs no sub-worktrees.
4. When both return `DONE`, merge both sub-branches into the feature branch, remove the sub-worktrees and delete the sub-branches.
5. **Build check** in the feature worktree, cheap and scripted checks first and in this order: build, type check, lint, text check, slop check, the whole unit suite. The slop check reads only the changed UI files: `node <SKILL_DIR>/scripts/slopcheck.mjs --changed <base>`, where `<base>` is the commit the feature branch started from. A finding goes to the Frontend Dev. It may be answered with a `slop-allow` comment only for the project's real brand or a design link the user gave, and the design gate reads each one. Stop at the first one that fails. Use the scripts that exist and skip missing ones as `none`. Use the gate result cache in `rules/core.md`: a gate that passed on this tree is cited, not run again. After a build step the tree has changed, so expect a real run. The build check does not run browser tests. A failure goes to the owner as a fix, written to `F/findings/build-check.md`. Fixes there follow the fix loop rules. Repeat until it passes.
6. `TRK set F tasks.done=<n> tests.unit=<n>`.

## Step 5: Verify

0. **Cheap checks first.** Run build, types, lint, the text check, the slop check on changed UI files and the unit suite, in that order, through the gate result cache, before any verifier starts. If one fails, send it back to the builder that owns the file as a fix, written to `F/findings/build-check.md`. This counts as a fix round. Do not start the Code Reviewer, Security Researcher, QA Engineer or Design QA until all cheap checks pass. No gate is skipped: they run after the cheap checks, not instead of them.
1. Write the diff file `CACHE_DIR/diffs/<slug>-round-<n>.diff`: the commit list, the stat, and `git diff -U10 <base>..HEAD` leaving out `trackers/`. Diffs live in `CACHE_DIR/diffs`, never under `F/docs`, so the text check does not read code as prose.
2. If `rules/project.md` names a sandbox, make sure the test environment runs in it.
3. `TRK set F step=verify gates.review=running gates.security=running gates.qa=running gates.design=running`.
4. Dispatch in parallel every verifier the route keeps, and always those `routecheck.mjs` requires. A full route has all four. A `small` feature gets only the Security Researcher and the QA Engineer, and the review gate is left idle until the audit. A `lean` feature gets the Lean Verifier, the Security Researcher and the QA Engineer, as in "Lean features". Give each the sections it needs, not the whole spec:
   - **Code Reviewer** (`roles/code-reviewer.md`) with the spec and the diff file
   - **Security Researcher** (job 2)
   - **QA Engineer** (job 2)
   - **Design QA** (`roles/design-qa.md`). Skip for a feature with no screens and leave that gate idle.
5. For a critical-path feature, the QA dispatch also asks for the extra checks that `rules/project.md` lists for the critical path.
6. Record each gate result with `TRK set F gates.<name>=pass|fail`. Record every finding with `TRK finding F ...`. Update `tests.browser`, `tests.security`, `tests.failed` and `criteria.proven`.
7. Screenshots for review go to a per-run folder, `F/reports/run-<n>/`. The committed set is overwritten only by the final run. Run the whole test suite in the feature worktree, including the tests the verifiers committed. A red suite counts as a failed gate for the owner of the failing test. Save a green browser suite in the gate cache as `browser`. QA, Design QA and the audit cite it while the tree is identical.
8. If every gate passed and the suite is green, go to step 6. A gate marked `skipped` by the route does not block. A gate passes with no open `CRITICAL` or `HIGH`. Open `MEDIUM` findings go to the Tech Lead at the audit, who accepts or dismisses each one. A `MEDIUM` the Tech Lead does not accept or dismiss enters the fix loop. Otherwise enter the fix loop.

## Fix loop

The limit is `fixRounds` in `config.yml`.

1. Increase the round: `TRK set F step=fix fixRound=<n>`.
2. Write `F/findings/round-<n>.md`: every open finding, grouped under one `## <owner>` heading per owner so each Fixer reads only its own section, with the verifier's file and the failing test for each. Include all open `CRITICAL`, `HIGH` and `MEDIUM` findings, because a `MEDIUM` is cheaper to fix in a round that runs anyway. List `LOW` findings at the end as optional.
3. Dispatch the **Fixer** (`roles/fixer.md`) for each owner that has findings. Run them one after another in the feature worktree. Give each Fixer only the finding block, the named file or files and the failing test or repro. Do not give it the spec, the plan or other findings, unless the finding links them.
4. A finding marked `Disputed` goes to the **Tech Lead** (job 3), who writes the ruling from `templates/dispute-ruling.md`. Follow the decision. On `UPHELD` the ruling names the role that changes the test, which is the verifier who owns it. That change is its own commit and comes before the fix.
5. Run the build check.
6. Mark fixed findings: `TRK fixed F --id <id> --commit <hash>`.
7. After any fix round, run the full unit suite and the fast gates: build, types, lint and unit tests, through the gate result cache. Give the Code Reviewer the fix diff. Browser and design gates run again only when the diff touches what they cover, and the browser suite follows the cache rule in `rules/core.md`. The security suite always runs again. The Tech Lead decides this and it is written in the tracker, in a re-check document from `templates/recheck.md`. Each re-run gate uses a fresh agent that is given `round-<n>.md`. Every verifier and QA re-check covers only the files changed since the previous round, `git diff --name-only <previous round head>..HEAD`, and the files that depend on them, as `rules/core.md` says under "Re-checks after a fix round". Put the list of both in the dispatch as an input file, `CACHE_DIR/diffs/<slug>-changed-round-<n>.txt`. Record the head of each round in `CACHE_DIR/diffs/<slug>-round-<n>.diff`. The first round was a full read, and nothing is skipped that a fix could have affected. When only the audit failed, run the gate that owns each failing item. The security gate also runs again, with its whole suite, whenever a fix touched sign-in, access checks or money.
   If a fix touches an area in `riskyAreas` that the approved plan did not, ask the user before the fix is committed.
8. All gates pass: go to step 6. A gate still fails and rounds remain: next round. No rounds remain: stop.

**Stopping.** Write `F/reports/stop-report.md` from `templates/stop-report.md`. `TRK set F step=stopped "waitingFor=your decision"`. Tell the user what still fails, what was tried and the options. Do not start another round.

## Step 6: Audit and pull request

1. `TRK set F step=audit gates.audit=running`.
2. Dispatch the **Tech Lead** (job 4).
3. `AUDIT_FAILED`: treat the failing items as findings and go to the fix loop. It counts as a round.
4. `AUDIT_PASSED`: the pull request is open.
   - The Tech Lead's rebase changes commit hashes the tracker has recorded. After the rebase run `TRK rehash F` so the links stay true.
   - Write `F/reports/feature-report.md` from `templates/feature-report.md`.
   - `TRK set F gates.audit=pass "waitingFor=your merge" prUrl=<pull request link>` and add the final log entries.
   - Run the unslop pass in text mode. Commit the tracker folder, and push it when the project has a remote, so the pull request shows it.
   - Rebuild the list of all features from the main checkout: `TRK index trackers --worktrees .worktrees`.
5. Tell the user: the pull request link, the tracker path, and the three report paths. Say plainly that the loop does not merge.

## Token budget

`budget` in `config.yml` sets `tokens` and `ask_at`. `tokens: 0` means no limit and this section is skipped.

1. After every agent returns, record what it used: `TRK tokens F --step <step> --agent <role> --in <n> --out <n>`. Use the usage the host reports for that agent. If the host gives one number, use `--total <n>`. If it gives none, use `--total` with `--note estimate` and an estimate from the size of the files the agent read and wrote. Record your own use as agent `orchestrator` at the end of each phase.
2. After each phase run `TRK tokens F`. The phases are Understand, Plan, Build, Verify, each fix round and Audit. It prints the total and the share of the budget.
3. At or above `ask_at` of the budget, stop before the next phase. Run `TRK set F "waitingFor=your decision on the token budget"`. Tell the user the total, the budget, the phase that just finished, the phases left and a rough estimate of what they cost, marked as an estimate. Offer two choices: raise the budget and go on, or stop here. Wait for the answer. A pause never skips or shortens a gate. If the user raises the budget, run `TRK set F budget=<new>` and clear `waitingFor`.
4. At 100 percent ask again, even if the user already said to go on at `ask_at`, unless they raised the budget. Never start an agent past the budget without an answer. Never exceed it silently.
5. In an unattended run follow "When the user cannot be asked" in `rules/core.md`. Write the question, finish the phase that is running, then stop with a stop report that says the budget was reached. Do not start the next phase.

## After the merge

When the user says the pull request is merged, or `resume` finds it merged:

1. Check for leftover processes the agents started and stop them. Then remove the feature's worktrees and local branches. On Windows, clean `node_modules` in a worktree before removing it. Run `git worktree prune`.
2. `TRK set F step=done waitingFor=` on `development` after pulling, then commit the tracker.
3. **Lessons.** If the same kind of finding appeared in two rounds, or in an earlier feature too, add one line to `trackers/lessons.md` saying what to do differently. Planner and builders read that file at the start of every feature.

## Unslop pass

The pass runs after every step. To keep cost low, text is checked by a script and an agent is used only where judgement is needed.

| After | What runs |
|---|---|
| Intake | Nothing. It produces only the tracker |
| Understand | Script: `node <SKILL_DIR>/scripts/textcheck.mjs F/docs` |
| Plan | Script, on `F/docs` |
| Build | Script on `F/docs`. Then one **unslop dispatch** (`roles/unslop.md`), one agent with a code part and a screens part: the code part for a `full` feature, the screens part when the feature has screens. A lean feature gets the screens part only. When the diff has fewer than `unslopCodeMaxLines` changed lines, the code part is cheap: the orchestrator or the Frontend Dev runs the text check and a one-line self check (no narrating comments, no debug logging, no unused code, no single-use wrappers) and records the result in the tracker. The screens part still runs as the real agent when the diff touches UI copy or styles. The pass is never skipped The script result goes through the gate cache, so an unchanged folder is not checked again |
| Each fix round | Script on `F/findings`. The unslop agent in `screens` mode only when a screen changed |
| Audit and pull request | Script, on `F/reports` and `F/docs` |

Every agent also runs the text check on its own documents before it returns, so the script here normally finds nothing. If it does report something, fix those lines yourself. They are one-line edits. Dispatch the unslop agent in `text` mode only when a document needs more than that.

The unslop agent's commits are recorded like any other. If it reports something for a person to decide, pass that on to the user at the end of the step.

## What you never do

- Merge into `development`, `staging` or `production`, or deploy anything
- Touch production systems or call a third-party system the project marks as off limits
- Skip a check that `routecheck.mjs` requires, record a skipped check as passed, lower a severity or start a round beyond the limit
- Skip git hooks or force push
- Add infrastructure or a dependency without asking, other than the test tooling installed at intake
- Let a builder verify its own work
