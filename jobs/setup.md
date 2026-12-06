# Job: setup

Prepare a project for team-skill without asking the user anything that the code can answer. It runs by itself the first time a feature starts in a project, and the user can run it again with `/team-skill setup` after the project changes.

The result is two files inside the project, so one installed skill serves every project:

| File | Made from |
|---|---|
| `.claude/team-skill/project.md` | `SKILL_DIR/rules/project.md`, filled in from the code |
| `.claude/team-skill/config.yml` | `SKILL_DIR/config.yml`, with this project's name and branches |

If both exist already and the user did not run `setup` by hand, there is nothing to do.

## 1. The repository

- Not a git repository: stop and tell the user to run `git init` and make a first commit. This is the only case where setup stops.
- Find the default branch: `main`, `master`, or what `git symbolic-ref refs/remotes/origin/HEAD` names.
- If `development` does not exist, create it locally from the default branch: `git branch development <default branch>`. Never push it. Tell the user it was created.

## 2. Read the project

Look, do not guess. Read only what answers a question below.

| Question | Where to look |
|---|---|
| Package manager | The lock file: `pnpm-lock.yaml`, `yarn.lock`, `bun.lockb`, `package-lock.json`. Python: `uv.lock`, `poetry.lock`, `requirements.txt` |
| Commands | `scripts` in `package.json`, `Makefile`, `pyproject.toml`. Map them to install, build, type check, lint, unit tests, dev server |
| Web app and API | Dependencies: `next`, `react`, `vue`, `svelte`, `@nestjs/core`, `express`, `fastify`, `fastapi`, `django`, `flask` |
| Database | `prisma`, `drizzle-orm`, `typeorm`, `sequelize`, `mongoose`, `sqlalchemy`, and the database they point at |
| Validation | `zod`, `yup`, `valibot`, `pydantic` |
| UI kit and icons | `components.json` for shadcn/ui, `tailwind`, and the icon package: `lucide-react`, `@tabler/icons-react`, `@heroicons/react`, `react-icons` |
| Browser tests | `@playwright/test`, `cypress` |
| Test file extension | The extension of the existing test files (`*.test.*`, `*.spec.*`, `test_*.py`). Write it to `tests.ext` in `config.yml`. With no tests yet, use the language of the source: `ts`, `js` or `py` |
| Layout | The top two levels of folders, leaving out `node_modules`, build output and hidden folders |
| Critical path | Folders or modules named for payments, billing, checkout, orders, wallet, auth. List them as candidates |

## 3. Write `.claude/team-skill/project.md`

Start from `SKILL_DIR/rules/project.md` and replace every line in angle brackets.

- Fill each table row with what step 2 found. A command that does not exist yet keeps its standard name, for example `pnpm typecheck`, and gets the note `add when first needed`.
- **What is being built:** two sentences from the README and the routes or pages you saw.
- **Hard rules:** start with these three, which suit almost every project. Add one only when the code clearly enforces it already.
  1. Every endpoint and server action checks the session and the permission itself.
  2. Every input is validated on the server with the project's validation library.
  3. Tokens, secrets and personal data never appear in logs or in client code.
- **Critical path:** the candidates from step 2, or `none yet`.
- **Sandbox:** the third-party clients you found, such as payment, email or SMS, as systems never to call for real. If none, write `none yet`.
- **Design tool:** `none. The Designer agent designs screens when a feature has no design link`.
- Remove the instruction lines at the top of the template. Keep every heading.

## 4. Write `.claude/team-skill/config.yml`

Copy `SKILL_DIR/config.yml`. Set `project` to the folder name. Set `branches.production` to the default branch, and keep `staging` and `development`. Set `icons.set` to the icon package from step 2, or keep the default when there is none.

## 5. Finish

- Run `node <SKILL_DIR>/scripts/textcheck.mjs .claude/team-skill/project.md` and fix what it reports.
- The Code Scout and the gate cache keep files in `.claude/team-skill/cache/`. Suggest adding `.claude/team-skill/cache/` to `.gitignore` if the user commits `.claude/team-skill/`. Do not edit `.gitignore` yourself. Never commit the cache.
- If the repository has no `.gitattributes` and the platform is Windows, suggest the one line `* text=auto eol=lf` in the setup report. Do not commit it.
- Do not commit the files. The user may commit them to share them with the team. The feature job ignores changes under `.claude/team-skill/` when it checks for a clean tree.
- Tell the user in at most six lines: the stack found, the commands found, any command still missing, the critical path candidates, and that both files can be edited at any time.

Then go back to the job that started setup, if any.
