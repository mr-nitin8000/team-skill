# Job: tiny

A trivial look or wording change: a colour, spacing, a font, a label, a line of copy or an icon. No subagent runs. You make the edit and check it yourself. The user accepted that no independent reviewer, security agent or design QA looks at a tiny change, and `scripts/speedcheck.mjs` is what keeps that safe. This file is the whole job. Do not read `jobs/feature.md`, role files or rules files while the run stays tiny. There is no plan step, no budget step and no tracker.

Read `CONFIG` and, from `PROJECT_RULES`, only the sections "Commands" and "Critical path". If `.claude/team-skill/project.md` is missing, run `jobs/setup.md` first.

## Not tiny

Leave this file and run `jobs/feature.md`, saying why in one line, when any of these holds: the request names an area in `riskyAreas` or the critical path, it brings a design link or `--critical`, it asks for any change of behaviour, it needs a new dependency or a new source file, or you are unsure.

## Steps

1. The working tree is clean, leaving out `.claude/team-skill/`. If not, stop and list what is uncommitted. Fetch `development` when there is a remote. Create `feature/<slug>` from it (from the local `development` without a remote). Remember this start point as `<base>`.
2. Find the place with a search. Read only the files you change. Edit them. Change no more than the request asks.
3. `node <SKILL_DIR>/scripts/speedcheck.mjs <repo> --base <base>`
   - Exit 0: go on.
   - Exit 3: stop tiny. Tell the user the reasons it printed. Do not reshape the edit to get past the check. Go to "Continue as lean".
   - Anything else: treat it as exit 3.
4. Cheap checks, stopping at the first failure: build, lint, `node <SKILL_DIR>/scripts/textcheck.mjs <changed .html files>` when there are any, and `node <SKILL_DIR>/scripts/slopcheck.mjs --changed <base>`. A script the project does not have is `none`.
5. Run the existing tests of the changed screen. If it has none, say so.
6. Take screenshots of the screen at 390 and 1440 wide, save them in `.claude/team-skill/cache/tiny/` and show them to the user. If you cannot take them, say so plainly here and in the pull request text.
7. If steps 4 to 6 made you edit again, repeat from step 3.
8. Commit only the files you changed, never with `git add -A`. The message follows the project's style, has no semicolons and no attribution to an AI tool. Never skip hooks.
9. Run step 3 once more on the commit. Then write the pull request text: what changed, the speedcheck line, each check with its result or `none`, the screenshot paths, and this sentence as it stands:

   > Tiny speed: no independent review, security or design QA agent ran on this change. The orchestrator made and checked it itself.

   Open the pull request into `development` when the project has a remote, otherwise give the user the text. Never merge and never deploy.

## Continue as lean

A risky area or critical path means `full` instead of `lean`. Commit the edit as it is on `feature/<slug>`, check out the branch you started from, and run `jobs/feature.md` at that speed. In its intake, add the worktree from the existing branch (`git worktree add .worktrees/<slug> feature/<slug>`, without `-b`) and use `<base>` as the start point of every diff. Tell the Planner that the edit already exists, so the agents verify it like any other build.
