# 0002. Test repositories on the real database engine

- Status: accepted, 2026-12-27
- Rules: DB-02, DB-03

## Context

In-memory databases such as H2 differ from Postgres, Oracle and SQL Server in types, locking and
SQL dialect. A test that passes on H2 says little about production.

## Decision

Repository tests run in containers on each engine that the service supports, through one shared
contract test. The build bans H2 and HSQLDB.

## Consequences

- `mvn verify` needs Docker. By default it runs Postgres, and CI runs the other engines.
- On Apple silicon, SQL Server has no native image. It needs Docker with Rosetta emulation: under
  QEMU the server crashed at startup when we tried it.
