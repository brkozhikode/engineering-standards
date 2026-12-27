# 0005. Architecture rules run from the parent POM

- Status: accepted, 2026-12-27
- Rules: ARCH-01 to ARCH-05, JAVA-01 to JAVA-03

## Context

The starter keeps its rules in a test class in the service. Every team would copy it, set its package
name and could then edit, narrow or forget it.

## Decision

- The rules are compiled into the `architecture-rules` library. `standards-parent` adds it and tells
  Surefire to run it in every build, against all compiled main classes. There is no package to set.
- A build with none of the four layer packages fails ARCH-01. Otherwise a service with other package
  names would pass without being checked.
- ARCH-04 checks for cycles inside every package, not only between the top-level ones.
- ARCH-03 also covers JPA, and ARCH-05 also covers the Jakarta `@Transactional`.
- JAVA-02 also covers `GregorianCalendar`, `DateFormat` and the date classes in `java.sql`.
- JAVA-01 also covers setters, `@Inject`, `@Resource` and custom injection annotations.
- JAVA-03 also covers Log4j, Logback, Commons Logging, JBoss Logging and `System.Logger`.

## Consequences

- Some code that passes in the starter's version fails here. Teams find out when they adopt it.
- A Maven module without layers, such as a client library, cannot use this parent without an
  exception.
- `-DskipTests` skips the rules too, and a service POM can override the plugins. CI must not skip
  tests, and CODEOWNERS must protect `pom.xml`.
