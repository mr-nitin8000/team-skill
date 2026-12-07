# Dispatch template

The orchestrator fills this in for every agent it starts. Replace each `<…>` with a real value. Paths are absolute. Leave out a line that does not apply. Never paste file contents or conversation history into a dispatch.

## Fixed order: stable first, task last

Model providers cache the start of a prompt. A cache hit needs that start to match byte for byte, and everything after the first difference is read at full price. So every dispatch has the same two parts in the same order:

- **Part 1, the shared prefix.** The same bytes for every agent of the feature. It holds the core rules, the return format, the paths of the project files and the standing instructions.
- **Part 2, the task.** The only part that changes: the role, the job, the round, the worktree and the inputs.

Rules for the orchestrator:

- Build Part 1 once per feature and copy it unchanged into every dispatch. Do not reword it, reorder it, or add a date, a round number, a role name or a path that differs between agents.
- Anything that differs between two dispatches goes in Part 2, at the end.
- Start Part 2 only after the last line of Part 1. Do not put task text above it.
- Agents of one feature that start close together share the cache. A dispatch that breaks the prefix costs full price for the whole prompt.

```
SKILL_DIR: <absolute path of the team-skill folder>
FEATURE_DIR: <absolute path of trackers/<slug>>
PROJECT_RULES: <absolute path of .claude/team-skill/project.md>
CONFIG: <absolute path of .claude/team-skill/config.yml>
CACHE_DIR: <absolute path of .claude/team-skill/cache>

Read in full before anything else: <SKILL_DIR>/rules/core-min.md. It holds the return format, the terse format and the stop rules. Then read <SKILL_DIR>/rules/core.md in full, unless your role file says to read only headings of it.
Then read the "Hard rules" and "Commands" sections of PROJECT_RULES.
`rules/project.md` means PROJECT_RULES, the project's own file. `config.yml` means CONFIG.
If <FEATURE_DIR>/../lessons.md exists, read it too.
Inputs are paths. Where an input names a section, read only that section.
Check the gate cache in CACHE_DIR before you rerun build, types, lint, unit tests or the text check.
Work only inside WORKTREE. Ask before you start if anything you need is missing.
Return in the format of <SKILL_DIR>/rules/core-min.md.

--- end of the shared prefix, the task follows ---

You are the <ROLE> for the feature "<TITLE>".
WORKTREE: <absolute path of the worktree you work in>
Read next, in full: <SKILL_DIR>/roles/<role>.md
Then read only the rules files that role file lists under Read, and none of those it lists under Skip.

Job: <the job name from the role file, when the role has more than one>
Round: <n, for fix rounds and re-checks>

Inputs, each a path with the section to read:
- <absolute path> (section "<heading>")
- <absolute path>

Decisions already taken that the inputs do not show:
- <one line each>
```

## Return caps

State the cap in Part 2. The return message is at most this many lines. The detail goes in the file.

| Role | Lines |
|---|---|
| code-scout, mechanical agents | 6 |
| planner, designer, design-reader | 10 |
| backend-dev, frontend-dev, fixer | 8 |
| code-reviewer, lean-verifier, design-qa, qa-engineer, security-researcher | 10 |
| unslop | 6 |
| tech-lead | 12 |

## Notes for the orchestrator

- One role per agent. Do not ask one agent to build and to verify.
- Set the model for the dispatch from `models` in `config.yml`, with `smallModels` or `leanModels` on top for a small or lean feature. An unslop dispatch with a screens part uses `models.unslop-screens`, or `sonnet` when that key is missing. Never run screen judgement on `haiku`.
- Pick the agent type as "Lean agent definitions" in `SKILL.md` says. The dispatch text is the same either way.
- For a mockup check (`design-qa`, `Job: mockup`) the inputs are only `design/direction.md`, `design/`, `design/shots/` and `rules/slop-signs.md`. No design spec, no Designer return, nothing about why it was drawn so.
- Pass by path, not by paste. The spec, plan, threat model, test plan and findings are files under `FEATURE_DIR`. Name the section each agent needs, such as `spec.md` section "Contract" for a backend task, or `findings/round-2.md` section "backend-dev" for a fixer. An agent that reads a whole document to find one section pays for the rest on every turn.
- For a verifier, list the spec sections and the diff file as inputs. Do not list any builder's report. The Code Reviewer, Unslop and the Lean Verifier get `git diff <base>...HEAD` with 30 lines of context around each hunk. They open a full file only when a hunk needs it.
- For a fixer, list only the finding block, the named files and the failing test or repro. No spec, plan or other findings, unless the finding links them.
- Give the design link as an input to the Design Reader and to Design QA. When the Designer made the design, give Design QA the folder `FEATURE_DIR/design/` instead.
- On a re-check round, list the files changed since the previous round and the files that depend on them. The agent re-checks those and nothing else.
- After the agent returns, open its detail file. Check that the commits it names exist with `git log`. Record the tokens it used. Then update the tracker.
