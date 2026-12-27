# Changelog

One version number covers the Maven parent, the architecture rules, the ESLint config, the shared
workflows and the shared files.

- **Major:** a team may have to change its build or its code layout.
- **Minor:** a new or stricter rule. Code that passed before can fail.
- **Patch:** fixes and wording. Nothing that passed before should fail.

## 0.1.1

- Fixed: services lost the weekly CodeQL scan when they moved to the shared workflows. The `ci.yml`
  template now also runs every Monday. The sync does not change your `ci.yml`, so add this under `on:`

  ```yaml
  schedule:
    - cron: '23 4 * * 1'
  ```

- The onboarding guide says to enable the dependency graph.

## 0.1.0

First release, a proof of concept. Compared with `agentic-sdlc-starter`:

- The architecture rules run from `standards-parent`. Services no longer have an
  `ArchitectureTest.java`.
- Stricter: ARCH-01, ARCH-03, ARCH-04, ARCH-05, JAVA-01, JAVA-02, JAVA-03, UI-02 and UI-03. See ADRs
  0005 and 0006.
- Services call shared workflows, and a drift check protects the shared files.
- google-java-format is 1.36.1, because 1.37.0 crashes inside Spotless 3.12.0.
