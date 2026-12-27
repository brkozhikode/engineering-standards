# Java standards

| Module | What teams get |
|---|---|
| `parent` | `standards-parent`: format, compiler warnings, banned libraries, coverage, mutation score, integration tests and the architecture rules |
| `architecture-rules` | The ARCH and JAVA rules. It comes with the parent |

## Use it

```xml
<parent>
  <groupId>io.github.brkozhikode</groupId>
  <artifactId>standards-parent</artifactId>
  <version>0.1.0</version>
  <relativePath/>
</parent>

<properties>
  <!-- Leaves the class with main() out of coverage. -->
  <standards.application-class>PaymentsApplication</standards.application-class>
</properties>
```

Then delete your own `ArchitectureTest.java` and the plugins that the parent already configures. Keep
`spring-boot-maven-plugin` in a service that you run. [The onboarding guide](../docs/onboarding.md)
has every step.

## Build it

You need JDK 25 and Maven 3.9 or later, but not Docker. From this folder:

```
mvn install
```

- `architecture-rules/src/test/java/fixtures` holds good code, and one folder for each mistake. The
  folder name starts with the only rule that may catch it.
- `parent/src/it` holds small services. `good*` must build. `bad-*` must fail for the reason in its
  `verify.groovy`.
