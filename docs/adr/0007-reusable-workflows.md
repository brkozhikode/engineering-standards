# 0007. Services call shared workflows

- Status: accepted, 2026-12-27
- Rules: DB-01 to DB-03, TEST-01, TEST-02, SEC-01

## Context

Each service could copy the starter's workflows, and could then change them. A service also controls
its own `pom.xml`, `.mvn` folder and npm scripts, and can use them to switch a check off.

## Decision

- This repository holds five workflows: `backend`, `frontend`, `database`, `security` and `mutation`.
  A service calls them from a short `ci.yml`, by release tag.
- The workflows do not trust the settings of the service:
  - Maven gets the "do not skip" options on its command line, where they win.
  - The frontend workflow runs each tool itself, with the coverage limits, and not `npm run verify`.
  - Test reports must show that tests ran and passed. Maven succeeds when no test runs.
- `ci-gate` is the one required check. It fails if any other job fails or is skipped.
- Third-party actions are pinned to a commit.

## Consequences

- A service can still weaken a check by replacing the configuration of a plugin or of ESLint.
  CODEOWNERS and review must catch that.
- The backend workflow only passes for services that use `standards-parent`.
- The scripts are read through `job.workflow_sha`, which GitHub Enterprise Server does not have.
- Private repositories need GitHub Code Security for the `security` workflow.
