// Copies the shared files into a service, or checks that they are unchanged.
//   node sync.mjs apply <service> <version>   update the shared files
//   node sync.mjs init  <service> <version>   the same, and add templates that do not exist yet
//   node sync.mjs check <service>             fail if a shared file differs from this version
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const STANDARDS = resolve(import.meta.dirname, '..');

// Only a marked part of these files is shared. The service owns the rest.
const SECTIONS = [
  { source: 'AGENTS.section.md', targets: ['AGENTS.md'], begin: '<!-- BEGIN engineering-standards', end: '<!-- END engineering-standards -->' },
  {
    source: 'CODEOWNERS.section',
    targets: ['.github/CODEOWNERS', 'CODEOWNERS', 'docs/CODEOWNERS'], // The order in which GitHub looks.
    begin: '# BEGIN engineering-standards',
    end: '# END engineering-standards',
    last: true,
  },
];

/** The changes that make a service match: { path, content }, where null content means delete. */
export function changes(service, { version, templates = false, standards = STANDARDS } = {}) {
  const read = (path) => (existsSync(safe(service, path)) ? readFileSync(join(service, path), 'utf8') : undefined);
  const config = JSON.parse(readFileSync(join(standards, 'config.json'), 'utf8'));
  const wanted = new Map();

  if (templates) {
    for (const path of files(join(standards, 'templates'))) {
      if (read(path) === undefined) wanted.set(path, readFileSync(join(standards, 'templates', path), 'utf8'));
    }
  }
  for (const path of files(join(standards, 'shared'))) {
    if (!SECTIONS.some(({ source }) => source === path)) {
      wanted.set(path, readFileSync(join(standards, 'shared', path), 'utf8'));
    }
  }
  for (const section of SECTIONS) {
    const target = section.targets.find((path) => read(path) !== undefined) ?? section.targets[0];
    const text = wanted.get(target) ?? read(target) ?? '';
    wanted.set(target, merge(text, readFileSync(join(standards, 'shared', section.source), 'utf8'), section, target));
  }
  if (version) {
    const call = new RegExp(`(uses:\\s*${config.owner}/${config.repository}/[^@\\s]+@)[^\\s#]+`, 'g');
    const folder = '.github/workflows';
    const own = existsSync(safe(service, folder)) ? readdirSync(join(service, folder)).map((name) => `${folder}/${name}`) : [];
    for (const path of new Set([...own, ...wanted.keys()].filter((path) => /^\.github\/workflows\/.+\.ya?ml$/.test(path)))) {
      wanted.set(path, (wanted.get(path) ?? read(path)).replace(call, `$1${version}`));
    }
  }
  for (const path of config.retired) wanted.set(path, null);

  return [...wanted]
    .filter(([path, content]) => (read(path) ?? null) !== content)
    .map(([path, content]) => ({ path, content }));
}

export function apply(service, options) {
  const list = changes(service, options); // Fails before the first write if anything is wrong.
  for (const { path, content } of list) {
    if (content === null) {
      rmSync(join(service, path));
    } else {
      mkdirSync(dirname(join(service, path)), { recursive: true });
      writeFileSync(join(service, path), content);
    }
  }
  return list.map(({ path }) => path);
}

function merge(text, section, { begin, end, last }, path) {
  const first = text.indexOf(begin);
  if (first === -1) return text === '' ? section : `${text.trimEnd()}\n\n${section}`;
  const stop = text.indexOf(end, first);
  if (stop === -1 || text.indexOf(begin, first + 1) !== -1) {
    throw new Error(`${path}: needs exactly one "${begin}" line and one "${end}" line. Fix it by hand.`);
  }
  const before = text.slice(0, first);
  const after = text.slice(stop + end.length).replace(/^\n/, '');
  if (!last || after.trim() === '') return before + section + after;
  return `${before}${after.trimEnd()}\n\n${section}`;
}

/** Refuses links, so that a service cannot make the sync read or write outside its folder. */
function safe(service, path) {
  let current = service;
  for (const part of path.split('/')) {
    current = join(current, part);
    if (lstatSync(current, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error(`${path}: ${part} is a symbolic link. Replace it with a real file or folder.`);
    }
  }
  return current;
}

function files(root) {
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== '.DS_Store')
    .map((entry) => relative(root, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .sort();
}

// The real path, because a check that is started through a link must not silently do nothing.
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, folder, version] = process.argv.slice(2);
  try {
    if (!folder || !['apply', 'init', 'check'].includes(command)) throw new Error('Usage: sync.mjs apply|init|check <service> [version]');
    const service = resolve(folder);
    if (command === 'check') {
      const wrong = changes(service);
      for (const { path, content } of wrong) console.log(content === null ? `${path}: no longer used, delete it` : `${path}: differs from the standards`);
      if (wrong.length > 0) {
        console.log('\nThese files are maintained in engineering-standards. Undo the edit here and propose it there.');
        process.exitCode = 1;
      } else console.log('Shared files OK');
    } else {
      if (!/^v\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error('Pass a release version such as v1.2.3');
      const changed = apply(service, { version, templates: command === 'init' });
      console.log(changed.length > 0 ? changed.join('\n') : 'Already up to date');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
