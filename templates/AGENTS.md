# Agent instructions

Read by GitHub Copilot, Claude Code and Devin. Keep it short. Your team owns this file, except for
the marked section at the end.

## This service

One or two sentences: what it does, and who uses it.

## Commands

| Task | Backend (`backend/`) | Frontend (`frontend/`) |
|---|---|---|
| Format | `mvn spotless:apply` | `npm run format` |
| Fast tests | `mvn test` | `npm test` |
| Everything CI checks | `mvn verify` (needs Docker) | `npm run verify` |

<!-- BEGIN engineering-standards: maintained centrally, do not edit between these markers -->
## Engineering standards

`docs/standards.md` lists each rule, its reason and what enforces it.

### Structure

- Backend: `api` -> `application` -> `domain`. `infrastructure` implements interfaces from `domain`.
- Frontend: `src/app` -> `src/features/<name>` -> `src/shared`. Features never import each other.
- Migrations: `db/migration/<engine>`, with the same file names for every engine the service supports.

### Rules

1. Write or change a test for every change in behaviour. Start from the acceptance criteria.
2. For a bug, first write a test that fails because of the bug.
3. Never edit or delete a migration that is already on `main`. Add a new one.
4. Money is `BigDecimal` in Java and a string in JSON and TypeScript. Never a float or a number.
5. Never weaken a check to make a build pass: no skipped tests, lowered thresholds, lint
   suppressions, or edits to architecture rules, lint config or workflows. Stop and ask.
6. No secrets, client data or production data in code, tests, prompts or logs.
7. A new dependency, a new pattern or a broken rule in `docs/standards.md` needs a human decision.
   Propose an ADR in `docs/adr/` and stop.
8. Keep each PR to one purpose. State which AI tool was used.
9. Run every check that CI runs on the side you changed before saying the work is done. If you
   cannot run one, say so in the PR. Never claim a check passed that you did not run.

### Skills

| When you need to | Use |
|---|---|
| Add or change a REST endpoint | `.claude/skills/add-rest-endpoint/SKILL.md` |
| Change the database schema | `.claude/skills/add-db-migration/SKILL.md` |
| Add a user interface feature | `.claude/skills/add-react-feature/SKILL.md` |
| Review changes before a pull request | `.claude/skills/review-changes/SKILL.md` |
<!-- END engineering-standards -->
