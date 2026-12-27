// Writes one small React project, lints it once with the real config, and checks each file.
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { ESLint } from 'eslint';
import standards from '../index.js';

const ROOT = join(import.meta.dirname, '.project');

const good = {
  'src/main.tsx': `import { App } from './app/App';\n\nexport const main = App;\n`,
  'src/app/App.tsx': `import { Orders } from '../features/orders';
import { label } from '../shared/label';

export function App() {
  return <main aria-label={label}><Orders /></main>;
}
`,
  'src/app/Lazy.tsx': `export const load = () => import('../features/orders');\n`,
  'src/features/orders/index.ts': `export { Orders } from './Orders';\n`,
  'src/features/orders/Orders.tsx': `import { useEffect, useState } from 'react';
import { request } from '../../shared/api/client';

export function Orders() {
  const [name, setName] = useState('');
  useEffect(() => {
    void request('/orders').then(setName);
  }, []);
  return <label>Name <input value={name} readOnly /></label>;
}
`,
  'src/features/customers/index.ts': `export const customers = 'customers';\n`,
  'src/shared/label.ts': `export const label = 'Orders';\n`,
  'src/shared/api/client.ts': `export async function request(path: string): Promise<string> {
  const response = await fetch(path);
  return response.text();
}
`,
};

const UI01 = ['boundaries/dependencies', /UI-01/];
const UI03 = [/no-restricted-(globals|properties)/, /UI-03/];

// name, file, code, the only ESLint rule that may report it, and its message
const bad = [
  [
    'feature imports feature',
    'src/features/orders/A.ts',
    `export { customers } from '../customers';`,
    ...UI01,
  ],
  [
    'feature loads feature with import()',
    'src/features/orders/B.ts',
    `export const load = () => import('../customers');`,
    ...UI01,
  ],
  [
    'feature imports app',
    'src/features/orders/C.ts',
    `import { App } from '../../app/App';\nexport const c = App;`,
    ...UI01,
  ],
  [
    'shared imports feature',
    'src/shared/D.ts',
    `import { customers } from '../features/customers';\nexport const d = customers;`,
    ...UI01,
  ],
  [
    'feature imports feature through an alias',
    'src/features/orders/E.ts',
    `import { customers } from '@/features/customers';\nexport const e = customers;`,
    ...UI01,
  ],
  [
    'app imports feature internals',
    'src/app/F.ts',
    `import { Orders } from '../features/orders/Orders';\nexport const f = Orders;`,
    'no-restricted-imports',
    /UI-02/,
  ],
  [
    'app re-exports feature internals',
    'src/app/G.ts',
    `export { Orders } from '../features/orders/Orders';`,
    'no-restricted-imports',
    /UI-02/,
  ],
  [
    'app loads feature internals with import()',
    'src/app/H.ts',
    `export const load = () => import('../features/orders/Orders');`,
    'no-restricted-syntax',
    /UI-02/,
  ],
  ['fetch', 'src/features/orders/I.ts', `export const i = () => fetch('/x');`, ...UI03],
  [
    'window.fetch',
    'src/features/orders/J.ts',
    `export const j = () => window.fetch('/x');`,
    ...UI03,
  ],
  [
    'globalThis.fetch',
    'src/features/orders/K.ts',
    `export const k = () => globalThis.fetch('/x');`,
    ...UI03,
  ],
  [
    'XMLHttpRequest',
    'src/features/orders/L.ts',
    `export const l = () => new XMLHttpRequest();`,
    ...UI03,
  ],
  [
    'image without a text alternative',
    'src/app/M.tsx',
    `export const M = () => <img src="/x.png" />;`,
    'jsx-a11y/alt-text',
    /alt/,
  ],
  [
    'click handler on a div',
    'src/app/N.tsx',
    `export const N = ({ go }: { go: () => void }) => <div role="button" onClick={go} onKeyDown={go}>Go</div>;`,
    'jsx-a11y/interactive-supports-focus',
    /tabbable/,
  ],
  [
    'conditional hook',
    'src/app/O.tsx',
    `import { useState } from 'react';\nexport function O({ on }: { on: boolean }) {\n  if (on) useState(0);\n  return null;\n}`,
    'react-hooks/rules-of-hooks',
    /conditionally/,
  ],
  [
    'unhandled promise',
    'src/app/P.ts',
    `export function p() {\n  Promise.resolve(1);\n}`,
    '@typescript-eslint/no-floating-promises',
    /Promises must be/,
  ],
  [
    'any',
    'src/app/Q.ts',
    `export const q = (x: any) => typeof x;`,
    '@typescript-eslint/no-explicit-any',
    /any/,
  ],
  [
    'console',
    'src/app/R.ts',
    `export const r = () => { console.log('x'); };`,
    'no-console',
    /console/,
  ],
];

const tsconfig = {
  compilerOptions: {
    target: 'ES2023',
    lib: ['ES2023', 'DOM'],
    module: 'ESNext',
    moduleResolution: 'bundler',
    jsx: 'react-jsx',
    strict: true,
    noEmit: true,
    paths: { '@/*': ['./src/*'] },
  },
  include: ['src'],
};

let results;

before(async () => {
  rmSync(ROOT, { recursive: true, force: true });
  write('tsconfig.json', JSON.stringify(tsconfig));
  for (const [file, code] of Object.entries(good)) write(file, code);
  for (const [, file, code] of bad) write(file, `${code}\n`);
  const eslint = new ESLint({
    cwd: ROOT,
    overrideConfigFile: true,
    overrideConfig: standards({ rootDir: ROOT }),
  });
  const linted = await eslint.lintFiles(['src']);
  results = new Map(
    linted.map(({ filePath, messages }) => [
      relative(ROOT, filePath).replaceAll('\\', '/'),
      messages,
    ]),
  );
});

after(() => {
  rmSync(ROOT, { recursive: true, force: true });
});

for (const file of Object.keys(good)) {
  test(`passes ${file}`, () => {
    assert.deepEqual(results.get(file), []);
  });
}

for (const [name, file, , rule, message] of bad) {
  test(`blocks: ${name}`, () => {
    const messages = results.get(file);
    assert.ok(messages.length > 0, 'nothing was reported');
    for (const found of messages) {
      assert.equal(found.severity, 2, 'must be an error');
      if (rule instanceof RegExp) assert.match(found.ruleId, rule);
      else assert.equal(found.ruleId, rule);
      assert.match(found.message, message);
    }
  });
}

test('needs rootDir', () => {
  assert.throws(() => standards({}), /rootDir/);
});

function write(file, text) {
  mkdirSync(dirname(join(ROOT, file)), { recursive: true });
  writeFileSync(join(ROOT, file), text);
}
