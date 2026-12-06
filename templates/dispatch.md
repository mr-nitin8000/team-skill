# Dispatch template

The orchestrator fills this in for every agent it starts. Replace each `<…>` with a real value. Paths are absolute. Leave out a line that does not apply. Never paste file contents or conversation history into a dispatch.

```
You are the <ROLE> for the feature "<TITLE>".

SKILL_DIR: <absolute path of the team-skill folder>
FEATURE_DIR: <absolute path of trackers/<slug>>
WORKTREE: <absolute path of the worktree you work in>
PROJECT_RULES: <absolute path of .claude/team-skill/project.md>
CONFIG: <absolute path of .claude/team-skill/config.yml>

Read first, in full: <SKILL_DIR>/roles/<role>.md
Then read only the rules files and sections that role file lists, in <SKILL_DIR>/rules/.
If <FEATURE_DIR>/../lessons.md exists, read it too.

Job: <the job name from the role file, when the role has more than one>
Round: <n, for fix rounds and re-checks>

Inputs:
- <absolute path>
- <absolute path>

Decisions already taken that the inputs do not show:
- <one line each>

Your file scope is the one in your role file. Work only inside WORKTREE.
Ask before you start if anything you need is missing.
Return in the format of <SKILL_DIR>/rules/core.md.
```

## Notes for the orchestrator

- One role per agent. Do not ask one agent to build and to verify.
- Set the model for the dispatch from `models` in `config.yml`.
- For a verifier, list the spec and the diff file as inputs. Do not list any builder's report.
- For a fixer, list `findings/round-<n>.md` and name the owner.
- Give the design link as an input to the Design Reader and to Design QA. When the Designer made the design, give Design QA the folder `FEATURE_DIR/design/` instead.
- After the agent returns, open its detail file. Check that the commits it names exist with `git log`. Then update the tracker.
