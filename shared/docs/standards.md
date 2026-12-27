# Engineering standards

Each rule says how it is enforced. "Review" means that no tool can check it, so a person must.

This file is maintained in
[engineering-standards](https://github.com/brkozhikode/engineering-standards). Change it there, not in
a team repository. The reasons behind the larger choices are in the
[decision records](https://github.com/brkozhikode/engineering-standards/tree/main/docs/adr).

| ID | Rule | Why | Enforced by |
|---|---|---|---|
| ARCH-01 | Dependencies point inwards: api, application, domain | Business rules survive a change of technology | ArchUnit |
| ARCH-02 | `domain` uses only the JDK | Fast tests, no framework lock-in | ArchUnit |
| ARCH-03 | SQL only in `infrastructure` | One place to change for each database | ArchUnit |
| ARCH-04 | No package cycles | Parts can be understood and moved separately | ArchUnit |
| ARCH-05 | `@Transactional` only in `application` | The use case owns the unit of work | ArchUnit |
| JAVA-01 | Constructor injection only | Classes can be tested without Spring | ArchUnit |
| JAVA-02 | `java.time` only | The old date classes are mutable and error-prone | ArchUnit |
| JAVA-03 | SLF4J only, no `System.out` | Logs reach the platform with context | ArchUnit |
| JAVA-04 | google-java-format, no compiler warnings | No style debates in review | Spotless, `-Werror` |
| API-01 | Errors are RFC 9457 problem documents | Clients handle every error the same way | Tests, review |
| API-02 | Paths are versioned: `/api/v1/...` | Changes do not break consumers | Review |
| API-03 | Money is a string in JSON | JavaScript numbers lose precision | Tests, review |
| DB-01 | Released migrations never change | Every environment has the same history | `check-migrations.sh` |
| DB-02 | Repository tests run on the real engine | H2 hides differences in locking and types | Maven Enforcer, Testcontainers |
| DB-03 | Every migration exists for every engine | No engine falls behind | `check-migrations.sh` |
| DB-04 | Destructive changes go in two releases | Allows rollback without data loss | DBA review (CODEOWNERS) |
| UI-01 | app, features, shared. No feature-to-feature imports | Features can be changed and removed alone | ESLint boundaries |
| UI-02 | Import a feature through its `index.ts` | Internals stay private | ESLint |
| UI-03 | One HTTP client | One place for errors and headers | ESLint |
| UI-04 | Strict accessibility lint | Legal duty, and better for everyone | jsx-a11y |
| TEST-01 | Coverage: 80% lines, 70% branches | A floor, not a goal | JaCoCo, Vitest |
| TEST-02 | Mutation score: 80% backend, 70% frontend | Proves that tests assert something | PIT, Stryker (weekly) |
| SEC-01 | No high-severity findings | Cheaper to fix before release | CodeQL, dependency review (once required in the ruleset) |
| GOV-01 | A human who is not the author approves | Segregation of duties | Ruleset |

## Exceptions

Raise a PR in your own repository that adds an ADR to `docs/adr/` with the rule ID, the reason, an
owner and an expiry date. A code owner of the standards approves it. When the date passes, fix the
code or renew the exception.

## Changing a rule

Raise a PR in `engineering-standards`. A rule keeps its ID for life: a retired ID is never reused,
because code comments, ADRs and review findings refer to it.
