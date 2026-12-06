# Security rules

Read by the Security Researcher, the Backend Dev, the Frontend Dev, the Code Reviewer and the Tech Lead. Security is part of building a feature, not a review at the end.

## Contents

1. The ten checks
2. How each check is proven
3. Project hard rules
4. Severity
5. What a finding contains
6. False positives to rule out

## 1. The ten checks

Apply these by default to every feature.

1. **Authentication.** Passwords, where they exist, are hashed with bcrypt or argon2. Sessions expire. Reset and one-time tokens expire within 30 minutes and work once. Login and one-time-code requests are rate limited. No auth secret reaches the browser.
2. **Access control.** Every read, change or delete checks that the signed-in user or staff member has the right to that exact record. Queries are scoped by owner. A client-supplied id alone is never trusted.
3. **Input validation.** Every input is validated on the server with a schema. Unknown fields are rejected. Uploads are checked for size, type and extension and scanned before use. Client-side validation is for comfort only.
4. **Secrets.** Never in the frontend bundle, never in the repository, never in a container image. Server-side environment or the secrets store only. The app fails at startup when a required secret is missing.
5. **CORS and headers.** No wildcard origin on anything private. Content Security Policy with nonces, strict cookie flags, frame rules.
6. **Rate limiting.** Login, signup, one-time codes, sensitive endpoints and anything costly have limits per account and per address.
7. **Error handling.** Users see a generic message. Stack traces, paths and internal names go to the server log only.
8. **Database.** Lookup, status and foreign key columns used in filters are indexed. No unbounded lists. Money uses exact numeric types.
9. **Logging and audit.** Auth attempts, errors and every state-changing action are recorded. Tokens, one-time codes, passwords, tax ids, phone numbers and email addresses never appear in logs.
10. **Rollback.** A change that alters data has a way back: a reversible migration or a stated restore step.

## 2. How each check is proven

When listing abuse cases, ask for each entry point and each actor (another client, lower-role staff, staff outside the client group, an outsider): what happens if they change an id, skip a step, repeat a request, send too much, send it out of order or send hostile content?

A check counts only when a test in `tests/security/<feature>.sec.<ext>` proves it.

| Check | Proof |
|---|---|
| Authentication | Request with no session returns 401. Expired or reused code is refused. The sixth wrong attempt is locked out. |
| Access control | The role matrix: every role against every server action and route of the feature. Plus one request for another user's record, which must fail. |
| Input validation | Malformed, oversized and hostile input to every field and upload returns 400 and changes nothing. |
| Secrets | Scan of the diff and of the built frontend bundle for key and token patterns. Scan of test-run logs for personal data patterns. |
| Headers | Assert the response headers on one page and one action of the feature. |
| Rate limiting | A burst above the limit gets at least one 429. |
| Error handling | A forced server failure returns the generic message and no stack trace. |
| Database | Each new query is checked for owner scope and for an index on its filter columns. |
| Audit | After each state-changing action the test reads the audit entry back. |
| Rollback | The migration runs up and down on a scratch database. |

Order of work for an audit:

1. Automated scans first: dependency audit at high level, secret scan, lint security rules.
2. Read the code paths that matter most: auth, every endpoint that takes input, every query, uploads, anything that moves money or orders.
3. Run the abuse cases from the threat model.
4. Walk the ten checks and fill any gap with a test.

## 3. Project hard rules

The hard rules in `rules/project.md` cannot be traded away. Check each one on every feature. These hold in every project:

- Every server endpoint and action checks session and permission itself. Hiding a button is not a control.
- Tests never bypass a security control. Third-party systems are reached only through the sandbox the project names.
- Brand name, domain and contact details are settings. No company, person, phone number or email address is hard-coded.

## 4. Severity

- **CRITICAL:** exposed secret, injection, missing access check on a sensitive action, plaintext credential, a race on money or orders, any bypass of a control that `rules/project.md` marks as mandatory.
- **HIGH:** cross-site scripting, server-side request forgery, missing rate limit on auth, personal data in logs, missing audit entry on a dangerous action.
- **MEDIUM:** weak header, verbose error, missing index on a hot query.
- **LOW:** hardening suggestions.

`CRITICAL` and `HIGH` block the security gate.

## 5. What a finding contains

- Severity and category
- `path:line`
- What is wrong, in one sentence
- Impact: what an attacker gains
- Proof: the failing test, with its path and name
- The fix you recommend
- A reference to the check number above

A finding with no failing test is a question, not a finding. Either write the test or mark it `NEEDS_CONTEXT`.

## 6. False positives to rule out

Before reporting, confirm it is not one of these: values in an example environment file, credentials clearly marked as test-only, public keys, checksum hashes, or a pattern inside a test fixture.

## Decisions that belong to the user

Do not code around these. List them in the report under "For the user":

- Allowed origins for CORS
- Network restrictions on the database
- Choice of monitoring and alerting service
- Anything that needs new infrastructure
