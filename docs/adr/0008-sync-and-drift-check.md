# 0008. Sync by pull request, and check for drift at the called version

- Status: accepted, 2026-12-27

## Context

ADR 0004 says that some files are copied into each service. They must be easy to update, and a team
must not be able to change them unnoticed.

## Decision

- `sync.yml` opens a pull request in every repository in `teams.json`, for a release that we choose.
  It updates the shared files and the version of the shared workflows. The team merges it.
- `standards.yml` compares a service with the standards at the version that the service calls. No list
  of checksums is kept in the service, because it could be edited along with the files.
- Only a marked section of `AGENTS.md` and `CODEOWNERS` is shared. In `CODEOWNERS` it must come last,
  because the last match wins.
- `CODEOWNERS` also covers files that can weaken a check, such as `pom.xml` and `eslint.config.js`.
- A GitHub App provides the access. Each job gets a token for one repository only.
- The sync never changes an existing branch and never reopens a pull request that a team closed.

## Consequences

- The private key of the App can change every connected repository. It belongs in the `sync`
  environment, with a required reviewer.
- The first sync replaces a team's own `copilot-instructions.md`, pull request template and any skill
  with the same name as a shared one. The pull request shows this.
- The sync does not update the version of the Maven parent or the ESLint package.
- The owner of the standards must approve many `pom.xml` and `package.json` changes. If that is too
  slow, narrow those lines.
