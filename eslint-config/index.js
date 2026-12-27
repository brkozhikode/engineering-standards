import { fileURLToPath } from 'node:url';
import js from '@eslint/js';
import boundaries from 'eslint-plugin-boundaries';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// An absolute path, so that it works however npm arranges the packages.
const typescriptResolver = fileURLToPath(import.meta.resolve('eslint-import-resolver-typescript'));

const HTTP = 'UI-03: use request() from shared/api/client.';
const FEATURE = 'UI-02: import the feature through its index.ts.';
const FEATURE_INTERNALS = 'features/[^/]+/.+';

/**
 * The UI rules in docs/standards.md.
 *
 * @param {{ rootDir: string }} options rootDir is the folder with tsconfig.json and src.
 */
export default function standards({ rootDir }) {
  if (!rootDir) throw new Error('Pass { rootDir: import.meta.dirname }');

  return tseslint.config(
    { ignores: ['dist', 'coverage', 'reports', '.stryker-tmp'] },
    js.configs.recommended,
    {
      files: ['src/**/*.{ts,tsx}'],
      // UI-04: strict accessibility lint.
      extends: [...tseslint.configs.strictTypeChecked, jsxA11y.flatConfigs.strict],
      languageOptions: {
        globals: globals.browser,
        parserOptions: { projectService: true, tsconfigRootDir: rootDir },
      },
      plugins: { 'react-hooks': reactHooks, boundaries },
      settings: {
        'import/resolver': { [typescriptResolver]: { project: rootDir } },
        'boundaries/root-path': rootDir,
        'boundaries/include': ['src/**/*'],
        'boundaries/dependency-nodes': ['import', 'export', 'dynamic-import'],
        'boundaries/elements': [
          { type: 'app', pattern: 'src/app' },
          { type: 'feature', pattern: 'src/features/*', capture: ['name'] },
          { type: 'shared', pattern: 'src/shared' },
        ],
      },
      rules: {
        ...reactHooks.configs.recommended.rules,
        // UI-01: app -> features -> shared. Features never import each other.
        'boundaries/dependencies': [
          'error',
          {
            default: 'disallow',
            message: 'UI-01: app -> features -> shared, and never from feature to feature.',
            policies: [
              {
                from: { element: { type: 'app' } },
                allow: { to: { element: { type: ['app', 'feature', 'shared'] } } },
              },
              {
                from: { element: { type: 'feature' } },
                allow: { to: { element: { type: 'shared' } } },
              },
              {
                from: { element: { type: 'shared' } },
                allow: { to: { element: { type: 'shared' } } },
              },
            ],
          },
        ],
        'no-restricted-imports': [
          'error',
          { patterns: [{ regex: FEATURE_INTERNALS, message: FEATURE }] },
        ],
        'no-restricted-syntax': [
          'error',
          {
            // no-restricted-imports does not see import().
            selector: `ImportExpression[source.value=/${FEATURE_INTERNALS.replaceAll('/', '\\u002F')}/]`,
            message: FEATURE,
          },
        ],
        'no-restricted-globals': [
          'error',
          { name: 'fetch', message: HTTP },
          { name: 'XMLHttpRequest', message: HTTP },
        ],
        'no-restricted-properties': [
          'error',
          ...['window', 'globalThis', 'self'].flatMap((object) =>
            ['fetch', 'XMLHttpRequest'].map((property) => ({ object, property, message: HTTP })),
          ),
        ],
        'no-console': 'error',
      },
    },
    {
      files: ['src/shared/api/client.ts'],
      rules: { 'no-restricted-globals': 'off', 'no-restricted-properties': 'off' },
    },
  );
}
