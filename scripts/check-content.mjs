// Checks the files that every team receives. Usage: node scripts/check-content.mjs [root]
import { existsSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionErrors } from './versions.mjs';

const RULE_ID = /\b(?:ARCH|JAVA|API|DB|UI|TEST|SEC|GOV)-\d{2}\b/g;
const BEGIN = '<!-- BEGIN engineering-standards';
const END = '<!-- END engineering-standards -->';
const SKIP = new Set(['.git', 'node_modules', 'target', 'test']);
const REVIEWERS = {
  'shared/.claude/agents/standards-reviewer.md': ['tools', ['Read', 'Grep', 'Glob']],
  'shared/.github/agents/standards-reviewer.agent.md': ['tools', ['read', 'search']],
  'shared/.devin/agents/standards-reviewer.md': ['allowed-tools', ['read', 'grep', 'glob']],
};

export function checkContent(root) {
  const errors = [];
  const read = (path) => readFileSync(join(root, path), 'utf8');
  const markdown = walk(root).filter((path) => path.endsWith('.md'));

  // Rule IDs: defined once, and every mention refers to a real rule.
  const defined = [...read('shared/docs/standards.md').matchAll(/^\| ([A-Z]+-\d{2}) \|/gm)].map((m) => m[1]);
  if (defined.length === 0) errors.push('shared/docs/standards.md: no rules found');
  for (const id of new Set(defined.filter((id, i) => defined.indexOf(id) !== i))) {
    errors.push(`shared/docs/standards.md: ${id} is defined twice`);
  }
  for (const path of markdown) {
    for (const id of new Set(read(path).match(RULE_ID))) {
      if (!defined.includes(id)) errors.push(`${path}: ${id} is not in the standards`);
    }
  }

  // Links: relative ones exist, and GitHub ones use the configured owner and repository.
  const { owner, repository } = JSON.parse(read('config.json'));
  for (const path of markdown) {
    const text = read(path);
    for (const [, target] of text.matchAll(/\]\(([^)#\s]+)[^)]*\)/g)) {
      if (!/^[a-z]+:/.test(target) && !existsSync(join(root, dirname(path), target))) {
        errors.push(`${path}: broken link ${target}`);
      }
    }
    for (const [, slug] of text.matchAll(/github\.com\/([\w.-]+\/engineering-standards)\b/g)) {
      if (slug !== `${owner}/${repository}`) errors.push(`${path}: ${slug} does not match config.json`);
    }
  }

  // Skills: the format that all three tools accept, and each one is listed for the agent.
  const section = read('shared/AGENTS.section.md');
  const skills = readdirSync(join(root, 'shared/.claude/skills'));
  for (const name of skills) {
    const path = `shared/.claude/skills/${name}/SKILL.md`;
    if (!existsSync(join(root, path))) {
      errors.push(`${path}: missing`);
      continue;
    }
    const { fields } = frontmatter(read(path));
    if (fields.name !== name) errors.push(`${path}: name must be "${name}"`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) errors.push(`${path}: invalid name`);
    const length = fields.description?.length ?? 0;
    if (length === 0 || length > 1024) errors.push(`${path}: description must be 1 to 1024 characters`);
    if (!section.includes(`.claude/skills/${name}/SKILL.md`)) {
      errors.push(`shared/AGENTS.section.md: does not list the skill ${name}`);
    }
  }
  for (const [, name] of section.matchAll(/\.claude\/skills\/([\w-]+)\/SKILL\.md/g)) {
    if (!skills.includes(name)) errors.push(`shared/AGENTS.section.md: skill ${name} does not exist`);
  }

  // Reviewers: the same text for each tool, and only tools that read.
  const bodies = new Set();
  for (const [path, [key, allowed]] of Object.entries(REVIEWERS)) {
    if (!existsSync(join(root, path))) {
      errors.push(`${path}: missing`);
      continue;
    }
    const { fields, body } = frontmatter(read(path));
    bodies.add(`${fields.name}\n${fields.description}\n${body}`);
    const tools = (fields[key] ?? '').match(/[^\s,"'[\]]+/g) ?? [];
    if (tools.length === 0) errors.push(`${path}: no ${key}, so every tool is allowed`);
    for (const tool of tools) {
      if (!allowed.includes(tool)) errors.push(`${path}: ${tool} is not a read-only tool`);
    }
  }
  if (bodies.size > 1) errors.push('standards-reviewer: the versions for each tool differ');

  // AGENTS.md: one marked section, and the template carries the current one.
  if (!section.startsWith(BEGIN) || !section.trimEnd().endsWith(END) || section.split(BEGIN).length !== 2) {
    errors.push('shared/AGENTS.section.md: must be one section between the BEGIN and END markers');
  }
  if (!read('templates/AGENTS.md').includes(section)) {
    errors.push('templates/AGENTS.md: the shared section is out of date');
  }
  errors.push(...versionErrors(root));
  return errors;

  function walk(dir) {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (SKIP.has(basename(path))) return [];
      return statSync(path).isDirectory() ? walk(path) : [relative(root, path)];
    });
  }
}

// Handles the YAML used here: "key: value", and "key:" followed by "  - item" lines.
function frontmatter(text) {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  if (!match) return { fields: {}, body: text };
  const fields = {};
  let key;
  for (const line of match[1].split('\n')) {
    const field = /^([\w-]+):\s*(.*)$/.exec(line);
    if (field) fields[(key = field[1])] = field[2];
    else if (key) fields[key] += ` ${line.replace(/^\s*-\s*/, '')}`;
  }
  return { fields, body: match[2] };
}

// The real path, because a check that is started through a link must not silently do nothing.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const errors = checkContent(resolve(process.argv[2] ?? '.'));
  for (const error of errors) console.error(error);
  console.log(errors.length === 0 ? 'Content OK' : `${errors.length} problem(s)`);
  process.exitCode = errors.length === 0 ? 0 : 1;
}
