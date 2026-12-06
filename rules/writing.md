# Writing rules

Read by every agent. These cover all text a person will read: documents, tracker entries, reports, UI copy, commit messages and pull requests. Code keeps its normal formatting.

## The rules

1. **No semicolons in text.** A sentence that needs one becomes two sentences. This does not apply inside code blocks or to code itself.
2. **Plain words and short sentences.** Write the way a careful colleague explains something in person.
3. **Say the thing.** Lead with what happened or what to do. Give the reason after.
4. **No hype and no filler.** Never write words such as `seamless`, `supercharge`, `unlock`, `robust`, `cutting-edge`, `leverage` or `delve`. Do not write "it is worth noting" or "please note".
5. **No exclamation marks.** No emoji.
6. **Sentence case** for headings, labels and buttons. No full stop on a label or a button.
7. **Never use a banned name.** Names in `writing.bannedNames` in `config.yml` never appear. Product name, domain and contact details come from settings.
8. **No attribution to an AI tool** in commits, pull requests, comments or documents. Work goes out under the user's identity.
9. **Numbers carry units.** Write 25 ms, 3 rounds, 5 MB. Money in the product uses Indian grouping and the rupee sign.
10. **Dates as DD/MM/YYYY** in documents. Times in 24-hour form.
11. **One word for one thing.** Use the names in `rules/project.md`, such as Brain Server and User Gateway Server, every time.

## UI copy

- Name things the way the user thinks of them, not the way the system stores them.
- A button says what happens: "Send invoice", not "Submit".
- Use the same verb for the same action through a whole flow.
- An error says what went wrong and how to fix it. No apology and no blame.
- An empty state says what will appear here and how to add the first item.
- Never show a change, such as a rise or fall, without saying what it is compared with.
- Never invent data, testimonials or claims.

## Commit messages

```
type(scope): summary
```

- Types: feat, fix, refactor, perf, docs, test, chore, build, ci, style, revert.
- Summary in the imperative, no full stop, aim for 50 characters, 72 at most.
- Add a body only when the reason is not obvious, or for a breaking change, a migration or a security fix. Explain why, not what. Wrap at 72 characters.
- A breaking change gets `!` after the type and a `BREAKING CHANGE:` footer with the way to migrate.
- Never write "this commit", "now" or "currently". Never repeat the file name.

Example:

```
fix(invoices): limit PDF download to the owner

A client could fetch another client's document by changing the id.
The query is now scoped by the session's client id.
```

## Pull requests

Title: the same form as a commit summary. A release pull request is titled `release: vX.Y.Z`.

Body:

```
## What
Two or three sentences on what this feature does for the user.

## Evidence
- Acceptance criteria: 7 of 7 proven
- Tests: 43 unit, 12 browser, 9 security, all passing
- Gates: review, security, QA, design QA, audit all green
- Reports: trackers/<feature>/reports/

## Notes for the reviewer
Decisions taken, anything left open, any migration.
```

## Checking text before it ships

Run the text check on every document you write or change:

```
node <SKILL_DIR>/scripts/textcheck.mjs <file or folder>
```

It skips fenced code blocks, `data:` URIs and the folders in `writing.ignorePaths` in `config.yml`. It accepts `--config <path>`, looks for the config next to the main worktree when the working folder has none, and prints which config it used. It reports semicolons outside code, exclamation marks, hype words, attribution lines and names from the banned list in `config.yml`. Fix every finding. The check is mechanical, so also read the text once for the rules it cannot see.
