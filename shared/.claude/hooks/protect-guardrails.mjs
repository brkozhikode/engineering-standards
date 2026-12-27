// Stops Claude Code from editing the checks that judge its own work, and released migrations.
// This is quick local feedback. The drift check, CODEOWNERS and review are the real control.
import { existsSync } from 'node:fs';

const PROTECTED = [
  /(^|\/)\.github\//,
  /(^|\/)\.claude\/(settings\.json$|hooks\/|agents\/|skills\/(add-db-migration|add-react-feature|add-rest-endpoint|review-changes)\/)/,
  /(^|\/)\.devin\/agents\//,
  /(^|\/)(AGENTS|CLAUDE)\.md$/,
  /(^|\/)docs\/standards\.md$/,
  /(^|\/)\.mvn\//,
  /(^|\/)archunit(\.properties|_ignore_patterns\.txt)$/,
  /(^|\/)(eslint|stryker)\.config\.\w+$/,
];
const MIGRATION = /(^|\/)db\/migration\/.+\.sql$/;

let input = '';
for await (const chunk of process.stdin) input += chunk;

let file;
try {
  file = JSON.parse(input).tool_input?.file_path;
} catch {
  block('The hook could not read its input.');
}
if (typeof file === 'string') {
  const path = file.replaceAll('\\', '/');
  if (PROTECTED.some((pattern) => pattern.test(path))) {
    block(`${path} is a guardrail. Explain the change you need and let a human make it.`);
  }
  if (MIGRATION.test(path) && existsSync(file)) {
    block(`${path} already exists. Add a new migration. If this one is not on main yet, ask the user.`);
  }
}

function block(message) {
  console.error(message);
  process.exit(2); // Exit code 2 blocks the tool call and shows the message to the agent.
}
