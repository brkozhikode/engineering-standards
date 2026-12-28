// Everything here is released with one version number, from config.json.
//   node versions.mjs set <1.2.3>     write a new version everywhere
//   node versions.mjs check <v1.2.3>  fail unless this release tag matches every file
//   node versions.mjs notes           print the changelog entry of the current version
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const V = String.raw`\d+\.\d+\.\d+(?:-[\w.]+)?`;
const maven = (artifact) => String.raw`<artifactId>${artifact}</artifactId>\s*<version>(${V})<`;
const calls = String.raw`engineering-standards/\.github/workflows/\w+\.yml@v(${V})`;

// Each pattern must match at least once, and its group is the version.
const PLACES = {
  'config.json': [String.raw`"version": "(${V})"`],
  'java/pom.xml': [maven('standards-build')],
  'java/architecture-rules/pom.xml': [maven('architecture-rules')],
  'java/parent/pom.xml': [maven('standards-parent'), String.raw`<standards\.version>(${V})<`],
  'java/README.md': [maven('standards-parent')],
  'eslint-config/package.json': [String.raw`^  "version": "(${V})"`],
  'eslint-config/package-lock.json': [String.raw`"name": "@[\w-]+/eslint-config",\s*"version": "(${V})"`],
  'templates/.github/workflows/ci.yml': [calls],
  'templates/.github/workflows/mutation.yml': [calls],
  'docs/onboarding.md': [maven('standards-parent'), String.raw`eslint-config@(${V})`, String.raw`sync\.mjs init \S+ v(${V})`, String.raw`switch --detach v(${V})`],
};

export function versionErrors(root) {
  const { version } = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
  const errors = [];
  for (const [path, patterns] of Object.entries(PLACES)) {
    const text = readFileSync(join(root, path), 'utf8');
    for (const pattern of patterns) {
      const found = [...text.matchAll(new RegExp(pattern, 'gm'))].map((match) => match[1]);
      if (found.length === 0) errors.push(`${path}: no version found for ${pattern}`);
      for (const other of new Set(found.filter((v) => v !== version))) {
        errors.push(`${path}: has version ${other}, but config.json has ${version}`);
      }
    }
  }
  if (!notes(root)) errors.push(`CHANGELOG.md: no entry for ${version}`);
  return errors;
}

export function setVersion(root, version) {
  for (const [path, patterns] of Object.entries(PLACES)) {
    let text = readFileSync(join(root, path), 'utf8');
    for (const pattern of patterns) {
      text = text.replace(new RegExp(pattern, 'gm'), (all, old) => {
        const at = all.lastIndexOf(old);
        return all.slice(0, at) + version + all.slice(at + old.length);
      });
    }
    writeFileSync(join(root, path), text);
  }
}

export function notes(root) {
  const { version } = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
  const entries = readFileSync(join(root, 'CHANGELOG.md'), 'utf8').split(/^## /m).slice(1);
  const entry = entries.find((text) => text.split(/\s/, 1)[0] === version);
  return entry?.slice(entry.indexOf('\n')).trim();
}

if (process.argv[1] && import.meta.filename === realpathSync(process.argv[1])) {
  const root = resolve(import.meta.dirname, '..');
  const [command, value] = process.argv.slice(2);
  if (command === 'set' && new RegExp(`^${V}$`).test(value ?? '')) {
    setVersion(root, value);
    console.log(`Now add an entry for ${value} to CHANGELOG.md`);
  } else if (command === 'check') {
    const { version } = JSON.parse(readFileSync(join(root, 'config.json'), 'utf8'));
    const errors = versionErrors(root);
    if (value !== `v${version}`) errors.push(`The tag is ${value}, but config.json has ${version}`);
    for (const error of errors) console.error(error);
    if (errors.length > 0) process.exitCode = 1;
    else console.log(`Ready to release ${value}`);
  } else if (command === 'notes') {
    console.log(notes(root));
  } else {
    console.error('Usage: versions.mjs set <1.2.3> | check <v1.2.3> | notes');
    process.exitCode = 1;
  }
}
