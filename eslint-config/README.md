# @brkozhikode/eslint-config

The UI rules in the engineering standards, with strict TypeScript, React hooks and accessibility
rules.

## Use it

You need ESLint 9 and TypeScript 6. Replace your `eslint.config.js` with:

```js
import standards from '@brkozhikode/eslint-config';

export default standards({ rootDir: import.meta.dirname });
```

Then remove the ESLint plugins that this package brings: `@eslint/js`, `typescript-eslint`,
`globals`, `eslint-import-resolver-typescript`, and the `boundaries`, `jsx-a11y` and `react-hooks`
plugins. Run ESLint from the folder that holds `eslint.config.js`, with `--max-warnings 0`.

[The onboarding guide](../docs/onboarding.md) has every step.

## Change it

```
npm ci
npm test
```

`test/config.test.js` holds a small React project that must pass, and one file for each mistake that
must be blocked. Add a case there for every rule you change.
