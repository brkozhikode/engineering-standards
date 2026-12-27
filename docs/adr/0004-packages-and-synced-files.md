# 0004. Ship checks as packages and guidance as synced files

- Status: accepted, 2026-12-27

## Context

Copied checks drift, and nobody notices. But agents and GitHub read some files only from inside the
repository that they work on, so those files cannot come from a package.

## Decision

- **Packages and reusable workflows** carry everything a build can run: the Maven parent, the
  ArchUnit rules, the ESLint config and the CI jobs. Teams depend on a version.
- **Synced files** carry the rest: everything in `shared/`. A pull request updates them in each team
  repository, and a check fails if a team edits them there.
- **Templates** in `templates/` are copied once. The team owns them afterwards.

In `AGENTS.md`, only the section between the `engineering-standards` markers is synced.

## Consequences

- Teams choose when to upgrade, so several versions are in use at once.
- A team that needs a different rule raises an exception ADR and cannot simply edit the file.
