# 0009. One version for everything

- Status: accepted, 2026-12-27

## Context

A service uses the Maven parent, the ESLint package, the shared workflows and the shared files
together. With a version for each, nobody could say which combinations work.

## Decision

- One semantic version covers all of them, and `config.json` holds it. A check fails if any file has
  another version.
- A stricter rule is at least a minor version, because it can break a build that passed.
- Pushing a tag publishes the release. A published version is never replaced.
- Teams use exact versions, and update when they merge a pull request.

## Consequences

- A small change to one part releases all of them.
- Teams set the versions in `pom.xml` and `package.json` by hand, in the sync pull request.
- We support the latest release only.
