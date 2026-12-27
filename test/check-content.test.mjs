// Each check must pass the real content and block one deliberate mistake.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { checkContent } from '../scripts/check-content.mjs';
import { notes, setVersion, versionErrors } from '../scripts/versions.mjs';

const ROOT = resolve(import.meta.dirname, '..');
const PARTS = ['shared', 'templates', 'docs', 'config.json', 'README.md', 'AGENTS.md', 'CLAUDE.md', 'CHANGELOG.md', 'java', 'eslint-config'];

const STANDARDS = 'shared/docs/standards.md';
const SECTION = 'shared/AGENTS.section.md';
const SKILL = 'shared/.claude/skills/add-db-migration/SKILL.md';
const CLAUDE = 'shared/.claude/agents/standards-reviewer.md';
const COPILOT = 'shared/.github/agents/standards-reviewer.agent.md';
const DEVIN = 'shared/.devin/agents/standards-reviewer.md';

test('passes the real content', () => {
  assert.deepEqual(checkContent(ROOT), []);
});

const mistakes = [
  ['a rule defined twice', STANDARDS, (t) => t.replace('| ARCH-02 |', '| ARCH-01 |'), /ARCH-01 is defined twice/],
  ['an unknown rule ID', 'docs/adr/0001-layered-services.md', (t) => `${t}\nSee ARCH-99.`, /ARCH-99 is not in/],
  ['a broken link', 'README.md', (t) => `${t}\n[x](missing.md)`, /broken link missing\.md/],
  ['a link to another owner', STANDARDS, (t) => t.replaceAll('brkozhikode', 'other'), /does not match config/],
  ['a skill whose name differs from its folder', SKILL, (t) => t.replace(/^name:.*$/m, 'name: other'), /name must be/],
  ['a skill without a description', SKILL, (t) => t.replace(/^description:.*\n/m, ''), /description must be/],
  ['a skill that agents are not told about', SECTION, (t) => t.replace(/^.*add-db-migration.*\n/m, ''), /does not list the skill/],
  ['a listed skill that does not exist', SECTION, (t) => t.replace('add-db-migration', 'gone'), /skill gone does not exist/],
  ['a Claude Code reviewer with a shell', CLAUDE, (t) => t.replace('Glob', 'Glob, Bash(git diff *)'), /Bash.* not a read-only/],
  ['a Copilot reviewer that can edit', COPILOT, (t) => t.replace('"search"', '"search", "edit"'), /edit is not a read-only/],
  ['a Devin reviewer with a shell', DEVIN, (t) => t.replace('  - glob', '  - glob\n  - exec'), /exec is not a read-only/],
  ['a reviewer with no tool limit', DEVIN, (t) => t.replace(/allowed-tools:\n(  - .*\n)+/, ''), /every tool is allowed/],
  ['reviewers that differ', COPILOT, (t) => `${t}\nBe kind.`, /versions for each tool differ/],
  ['a missing end marker', SECTION, (t) => t.replace(/<!-- END.*\n/, ''), /BEGIN and END markers/],
  ['a stale template', 'templates/AGENTS.md', (t) => t.replace('Never a float', 'Maybe a float'), /out of date/],
  ['a parent POM with another version', 'java/parent/pom.xml', (t) => t.replace('<standards.version>0', '<standards.version>9'), /parent\/pom\.xml: has version 9/],
  ['a template that calls another version', 'templates/.github/workflows/ci.yml', (t) => t.replace('backend.yml@v', 'backend.yml@v9'), /ci\.yml: has version 9/],
  ['a file that lost its version', 'docs/onboarding.md', (t) => t.replace(/<version>.*<\/version>/, ''), /onboarding\.md: no version found/],
  ['a version without a changelog entry', 'CHANGELOG.md', (t) => t.replace(/^## /gm, '## x'), /no entry for/],
];

for (const [name, path, change, expected] of mistakes) {
  test(`blocks ${name}`, (t) => {
    const root = mkdtempSync(join(tmpdir(), 'standards-'));
    t.after(() => rmSync(root, { recursive: true }));
    for (const part of PARTS) cpSync(join(ROOT, part), join(root, part), { recursive: true, filter: (path) => !/\/(node_modules|target)$/.test(path) });
    const before = readFileSync(join(root, path), 'utf8');
    const after = change(before);
    assert.notEqual(after, before, 'the test did not change the file');
    writeFileSync(join(root, path), after);
    assert.match(checkContent(root).join('\n'), expected);
  });
}

test('set-version changes every place, and only the changelog is left to write', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'standards-'));
  t.after(() => rmSync(root, { recursive: true }));
  for (const part of PARTS) cpSync(join(ROOT, part), join(root, part), { recursive: true, filter: (path) => !/\/(node_modules|target)$/.test(path) });
  assert.match(notes(root), /\w/);
  setVersion(root, '7.8.9');
  assert.deepEqual(versionErrors(root), ['CHANGELOG.md: no entry for 7.8.9']);
  assert.match(readFileSync(join(root, 'java/parent/pom.xml'), 'utf8'), /<artifactId>spring-boot-starter-parent<\/artifactId>\s*<version>4\.2\.1</, 'must not touch other versions');
});
