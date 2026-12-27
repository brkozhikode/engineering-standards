import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { apply, changes } from '../scripts/sync.mjs';

const ROOT = resolve(import.meta.dirname, '..');

function folder(t) {
  const root = mkdtempSync(join(tmpdir(), 'sync-'));
  t.after(() => rmSync(root, { recursive: true }));
  return {
    root,
    read: (path) => readFileSync(join(root, path), 'utf8'),
    write: (path, text) => {
      mkdirSync(dirname(join(root, path)), { recursive: true });
      writeFileSync(join(root, path), text);
    },
  };
}

/** A service that was set up with "init". */
function service(t) {
  const made = folder(t);
  apply(made.root, { version: 'v1.0.0', templates: true });
  return made;
}

test('init sets up an empty service, and a second run changes nothing', (t) => {
  const { root, read } = service(t);
  assert.match(read('.github/workflows/ci.yml'), /backend\.yml@v1\.0\.0/);
  assert.equal(read('CLAUDE.md'), '@AGENTS.md\n');
  assert.deepEqual(changes(root), []);
  assert.deepEqual(apply(root, { version: 'v1.0.0', templates: true }), []);
});

test('apply keeps what the team wrote', (t) => {
  const { root, read, write } = folder(t);
  write('AGENTS.md', '# Ours\n\nOur notes.\n');
  write('.github/CODEOWNERS', '* @team\n');
  write('.claude/skills/ours/SKILL.md', 'ours');
  write('.github/workflows/ci.yml', 'uses: brkozhikode/engineering-standards/.github/workflows/backend.yml@v0.9.0 # note\nuses: actions/checkout@v7\n');
  apply(root, { version: 'v1.0.0' });
  assert.match(read('AGENTS.md'), /^# Ours\n\nOur notes\.\n\n<!-- BEGIN/);
  assert.match(read('.github/CODEOWNERS'), /^\* @team\n\n# BEGIN/);
  assert.equal(read('.claude/skills/ours/SKILL.md'), 'ours');
  assert.equal(read('.github/workflows/ci.yml'), 'uses: brkozhikode/engineering-standards/.github/workflows/backend.yml@v1.0.0 # note\nuses: actions/checkout@v7\n');
  assert.equal(existsSync(join(root, '.claude/settings.json')), false, 'apply must not add templates');
  assert.deepEqual(changes(root), []);
});

test('teams may edit their own part of a shared file', (t) => {
  const { root, read, write } = service(t);
  write('AGENTS.md', `${read('AGENTS.md').replace('One or two sentences', 'We take payments')}\nMore of ours.\n`);
  write('.github/CODEOWNERS', `* @team\n${read('.github/CODEOWNERS')}`);
  write('.claude/settings.json', '{}');
  assert.deepEqual(changes(root), []);
});

test('uses the CODEOWNERS file that the service already has', (t) => {
  const { root, read, write } = folder(t);
  write('docs/CODEOWNERS', '* @team\n');
  apply(root, { version: 'v1.0.0' });
  assert.match(read('docs/CODEOWNERS'), /BEGIN engineering-standards/);
  assert.equal(existsSync(join(root, '.github/CODEOWNERS')), false);
});

const drift = [
  ['an edited skill', '.claude/skills/review-changes/checklist.md', (s) => `${s}x`],
  ['a reviewer that gained a shell', '.claude/agents/standards-reviewer.md', (s) => s.replace('Glob', 'Glob, Bash')],
  ['an edited rule', 'docs/standards.md', (s) => s.replace('80% lines', '10% lines')],
  ['an edited section', 'AGENTS.md', (s) => s.replace('Never weaken a check', 'Weaken a check')],
  ['a removed section', 'AGENTS.md', () => '# Ours\n'],
  ['an edited CODEOWNERS section', '.github/CODEOWNERS', (s) => s.replace(/^pom\.xml.*$/m, '')],
  ['an owner added after the section', '.github/CODEOWNERS', (s) => `${s}pom.xml @someone\n`],
];
for (const [name, path, change] of drift) {
  test(`check blocks ${name}, and apply repairs it`, (t) => {
    const { root, read, write } = service(t);
    const before = read(path);
    assert.notEqual(change(before), before);
    write(path, change(before));
    assert.deepEqual(changes(root).map((c) => c.path), [path]);
    apply(root, { version: 'v1.0.0' });
    assert.deepEqual(changes(root), []);
  });
}

test('check blocks a deleted file', (t) => {
  const { root } = service(t);
  rmSync(join(root, 'docs/standards.md'));
  assert.deepEqual(changes(root).map((c) => c.path), ['docs/standards.md']);
});

test('a retired file must go', (t) => {
  const { root, write } = service(t);
  const { root: standards } = folder(t);
  for (const part of ['shared', 'templates', 'config.json']) cpSync(join(ROOT, part), join(standards, part), { recursive: true });
  const config = JSON.parse(readFileSync(join(standards, 'config.json'), 'utf8'));
  writeFileSync(join(standards, 'config.json'), JSON.stringify({ ...config, retired: ['.claude/old.md'] }));
  write('.claude/old.md', 'old');
  assert.deepEqual(changes(root, { standards }), [{ path: '.claude/old.md', content: null }]);
  apply(root, { standards });
  assert.equal(existsSync(join(root, '.claude/old.md')), false);
});

test('refuses to write through a symbolic link', (t) => {
  const { root } = folder(t);
  const outside = folder(t);
  symlinkSync(outside.root, join(root, 'docs'));
  assert.throws(() => apply(root, { version: 'v1.0.0' }), /docs is a symbolic link/);
  assert.equal(existsSync(join(outside.root, 'standards.md')), false);
});

test('refuses broken markers and changes nothing', (t) => {
  const { root, write } = folder(t);
  write('AGENTS.md', '<!-- BEGIN engineering-standards -->\nno end');
  assert.throws(() => apply(root, { version: 'v1.0.0' }), /Fix it by hand/);
  assert.equal(existsSync(join(root, 'docs')), false);
});

test('the command line reports drift and rejects a version that is not a release', (t) => {
  const { root, write } = service(t);
  const run = (...args) => spawnSync('node', [join(ROOT, 'scripts/sync.mjs'), ...args], { encoding: 'utf8' });
  assert.equal(run('check', root).status, 0);
  write('docs/standards.md', 'ours');
  const { status, stdout } = run('check', root);
  assert.equal(status, 1);
  assert.match(stdout, /docs\/standards\.md: differs/);
  assert.equal(run('apply', root, 'main').status, 1);
  assert.equal(run('apply', root).status, 1);
});

// open-sync-pr.sh, with a real Git remote and a fake gh that remembers its pull requests.
function team(t) {
  const { root } = folder(t);
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', ...args], { cwd, encoding: 'utf8' });
  mkdirSync(join(root, 'bin'));
  writeFileSync(join(root, 'bin/gh'), `#!/usr/bin/env bash\nif [[ "$2" == list ]]; then wc -l < "${root}/prs" | tr -d ' '; else echo "$*" | head -1 >> "${root}/prs"; fi\n`);
  chmodSync(join(root, 'bin/gh'), 0o755);
  writeFileSync(join(root, 'prs'), '');
  git(root, 'init', '-q', '--bare', '-b', 'main', 'origin.git');
  git(root, 'init', '-q', '-b', 'main', 'seed');
  git(join(root, 'seed'), 'commit', '-q', '--allow-empty', '-m', 'base');
  git(join(root, 'seed'), 'push', '-q', '../origin.git', 'main');
  const origin = join(root, 'origin.git');
  let copies = 0;
  return {
    git: (...args) => git(origin, ...args),
    prs: () => readFileSync(join(root, 'prs'), 'utf8').split('\n').filter(Boolean),
    sync: ({ branch = 'main' } = {}) => {
      const copy = `copy${++copies}`;
      git(root, 'clone', '-q', '-b', branch, 'origin.git', copy);
      apply(join(root, copy), { version: 'v1.0.0' });
      const env = { ...process.env, PATH: `${join(root, 'bin')}${delimiter}${process.env.PATH}` };
      const { status, stdout, stderr } = spawnSync(join(ROOT, 'scripts/open-sync-pr.sh'), [join(root, copy), 'o/team', 'v1.0.0'], { env, encoding: 'utf8' });
      assert.equal(status, 0, stderr);
      return stdout;
    },
  };
}

test('open-sync-pr: pushes a branch and opens one pull request, never touching main', (t) => {
  const { git, prs, sync } = team(t);
  sync();
  assert.equal(git('rev-list', '--count', 'main').trim(), '1');
  assert.match(git('show', '--stat', 'engineering-standards/v1.0.0'), /docs\/standards\.md/);
  assert.equal(prs().length, 1);
  assert.match(prs()[0], /pr create --repo o\/team --head engineering-standards\/v1\.0\.0/);

  const tip = git('rev-parse', 'engineering-standards/v1.0.0');
  assert.match(sync(), /already has a pull request/);
  assert.equal(prs().length, 1);
  assert.equal(git('rev-parse', 'engineering-standards/v1.0.0'), tip, 'must not overwrite the branch');
});

test('open-sync-pr: does nothing for a service that is up to date', (t) => {
  const { prs, sync } = team(t);
  sync();
  assert.match(sync({ branch: 'engineering-standards/v1.0.0' }), /up to date/);
  assert.equal(prs().length, 1);
});

const hook = (input) => spawnSync('node', [join(ROOT, 'shared/.claude/hooks/protect-guardrails.mjs')], { input, encoding: 'utf8' }).status;
const edit = (path) => hook(JSON.stringify({ tool_input: { file_path: path } }));

test('hook: allows normal files and new migrations', () => {
  for (const path of ['/x/backend/src/main/java/A.java', '/x/.claude/skills/ours/SKILL.md', '/x/db/migration/oracle/V999__new.sql']) {
    assert.equal(edit(path), 0, path);
  }
});

test('hook: blocks guardrails, released migrations and input it cannot read', (t) => {
  const { root, write } = folder(t);
  write('db/migration/oracle/V001__a.sql', '');
  const shared = ['docs/standards.md', 'AGENTS.md', '.github/CODEOWNERS', '.claude/agents/standards-reviewer.md', '.claude/skills/review-changes/checklist.md', '.devin/agents/standards-reviewer.md', '.claude/hooks/protect-guardrails.mjs'];
  for (const path of [...shared, 'frontend/eslint.config.js', 'backend/.mvn/maven.config', 'db/migration/oracle/V001__a.sql']) {
    assert.equal(edit(join(root, path)), 2, path);
  }
  assert.equal(hook('not json'), 2);
});

test('both checks also run when they are started through a symbolic link', (t) => {
  const { root } = folder(t);
  symlinkSync(ROOT, join(root, 'link'));
  const run = (...args) => spawnSync('node', args, { cwd: root, encoding: 'utf8' });
  mkdirSync(join(root, 'empty'));
  assert.equal(run('link/scripts/sync.mjs', 'check', 'empty').status, 1);
  assert.match(run('link/scripts/check-content.mjs', 'link').stdout, /Content OK/);
});
