// The scripts that the reusable workflows run. Each must pass good input and block bad input.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';

const SCRIPTS = resolve(import.meta.dirname, '../scripts');
const ALL = 'postgresql oracle sqlserver';

function folder(t) {
  const root = mkdtempSync(join(tmpdir(), 'scripts-'));
  t.after(() => rmSync(root, { recursive: true }));
  const write = (path, text) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  };
  const run = (script, ...args) => {
    const { status, stdout, stderr } = spawnSync(join(SCRIPTS, script), args, { cwd: root, encoding: 'utf8' });
    return { status, output: stdout + stderr };
  };
  return { root, write, run };
}

/** A repository whose main branch has V001 for three engines, with a feature branch checked out. */
function service(t) {
  const { root, write, run } = folder(t);
  const git = (...args) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { cwd: root });
  for (const engine of ALL.split(' ')) write(`db/${engine}/V001__a.sql`, 'select 1;');
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-qm', 'base');
  git('switch', '-qc', 'feature');
  const commit = () => {
    git('add', '-A');
    git('commit', '-qm', 'change', '--allow-empty');
  };
  const check = (engines = ALL, base = 'main') => {
    commit();
    return run('check-migrations.sh', 'db', engines, base);
  };
  return { root, write, check };
}

test('migrations: passes a new migration for every engine', (t) => {
  const { write, check } = service(t);
  for (const engine of ALL.split(' ')) write(`db/${engine}/V002__b.sql`, 'select 2;');
  assert.deepEqual(check(), { status: 0, output: 'Migrations OK\n' });
});

test('migrations: passes the first push, which has no base', (t) => {
  const { check } = service(t);
  assert.equal(check(ALL, '0'.repeat(40)).status, 0);
});

test('migrations: passes a scheduled run, which has no base commit', (t) => {
  const { root, check } = service(t);
  execFileSync('git', ['update-ref', 'refs/remotes/origin/main', 'main'], { cwd: root });
  assert.deepEqual(check(ALL, ''), { status: 0, output: 'Migrations OK\n' });
});

const badMigrations = [
  ['an edited migration', ({ write }) => write('db/oracle/V001__a.sql', 'select 9;'), /DB-01[^]*oracle\/V001/],
  ['a deleted migration', ({ root }) => { for (const e of ALL.split(' ')) rmSync(join(root, `db/${e}/V001__a.sql`)); }, /DB-01/],
  ['a migration that one engine lacks', ({ write }) => { write('db/postgresql/V002__b.sql', ''); write('db/oracle/V002__b.sql', ''); }, /DB-03: V002__b.sql is missing for sqlserver/],
  ['a folder that CI does not test', () => {}, /DB-03: sqlserver has migrations but/, 'postgresql oracle'],
  ['an engine without a folder', () => {}, /DB-03: V001__a.sql is missing for db2/, `${ALL} db2`],
  ['an unknown base commit', () => {}, /Not a valid/, ALL, 'f'.repeat(39) + 'e'],
];
for (const [name, change, expected, engines, base] of badMigrations) {
  test(`migrations: blocks ${name}`, (t) => {
    const repo = service(t);
    change(repo);
    const { status, output } = repo.check(engines, base);
    assert.notEqual(status, 0);
    assert.match(output, expected);
  });
}

const report = (tests, skipped, failures = 0) =>
  `<?xml version="1.0"?>\n<testsuite name="X" time="1" tests="${tests}" errors="0" skipped="${skipped}" failures="${failures}">\n</testsuite>\n`;
const requireTests = (run) => run('require-tests.sh', 'backend', 'surefire-reports', 'TEST-*.xml');

test('require-tests: passes when tests ran, in any module', (t) => {
  const { write, run } = folder(t);
  write('backend/a/target/surefire-reports/TEST-A.xml', report(3, 1));
  write('backend/target/surefire-reports/TEST-B.xml', report(2, 0));
  assert.deepEqual(requireTests(run), { status: 0, output: '4 test(s) ran for TEST-*.xml\n' });
});

for (const [name, path, text] of [
  ['no report', 'backend/pom.xml', ''],
  ['a report with no tests', 'backend/target/surefire-reports/TEST-A.xml', report(0, 0)],
  ['a report where every test was skipped', 'backend/target/surefire-reports/TEST-A.xml', report(2, 2)],
  ['a report of the wrong kind', 'backend/target/failsafe-reports/TEST-A.xml', report(2, 0)],
]) {
  test(`require-tests: blocks ${name}`, (t) => {
    const { write, run } = folder(t);
    write(path, text);
    const { status, output } = requireTests(run);
    assert.equal(status, 1);
    assert.match(output, /No test ran/);
  });
}

test('require-tests: blocks failures that Maven ignored', (t) => {
  const { write, run } = folder(t);
  write('backend/target/surefire-reports/TEST-A.xml', report(3, 0, 1));
  const { status, output } = requireTests(run);
  assert.equal(status, 1);
  assert.match(output, /1 test\(s\) failed/);
});
