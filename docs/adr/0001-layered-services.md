# 0001. Layered services with a framework-free domain

- Status: accepted, 2026-12-27
- Rules: ARCH-01 to ARCH-05

## Context

Services run on up to three database engines, and several AI tools and many engineers change them.
A structure that a build can check is worth more than one that is only written down.

## Decision

Use four packages: `api`, `application`, `domain` and `infrastructure`. Dependencies point inwards.
Repository interfaces live in `domain`, and `infrastructure` implements them.

## Consequences

- Business rules are tested without Spring or a database.
- Simple create-read services carry some extra mapping code.
