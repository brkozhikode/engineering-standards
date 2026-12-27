# 0006. UI rules ship as one ESLint package

- Status: accepted, 2026-12-27
- Rules: UI-01 to UI-04

## Context

The starter keeps its UI rules in `eslint.config.js` and lists seven plugins in `package.json`. Every
team would copy both, and could then change them.

## Decision

- `@brkozhikode/eslint-config` holds the rules and pins the plugins. A team's `eslint.config.js` is
  two lines.
- UI-02 also covers `import()`.
- UI-03 also covers `window.fetch`, `globalThis.fetch`, `self.fetch` and `XMLHttpRequest`.
- We stay on ESLint 9 for now. It reached end of life in August 2026, but `eslint-plugin-jsx-a11y`,
  which enforces UI-04, does not accept ESLint 10.

## Consequences

- A plugin update reaches teams as one version of this package.
- ESLint 9 gets no more fixes. Moving to ESLint 10 needs a new release of the accessibility plugin, or
  a replacement for it.
- The rules cover `src/app`, `src/features` and `src/shared`. Other folders in `src` are linted, but
  UI-01 does not limit what they import.
- A comment can still switch a rule off in one place. Review must catch that.
