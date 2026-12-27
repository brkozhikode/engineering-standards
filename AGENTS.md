# Agent instructions

This repository holds the engineering standards that other repositories use. A mistake here reaches
every team.

| Path | What it is |
|---|---|
| `shared/` | Copied into team repositories. Paths match the team repository |
| `shared/*.section*` | The marked sections of each team's `AGENTS.md` and `CODEOWNERS` |
| `scripts/sync.mjs` | Copies `shared/` into a service, or checks it for local edits |
| `templates/` | Copied once. Teams own them afterwards |
| `java/` | The Maven parent and the architecture rules |
| `eslint-config/` | The UI rules as an npm package |
| `.github/workflows/` | Workflows that services call. `ci.yml` checks this repository |
| `docs/adr/` | Why the standards are the way they are |
| `config.json` | Owner, package names and the version. Every file must match it |

## Commands

- `npm run set-version -- 1.2.3` changes the version everywhere. See `docs/releasing.md`.
- `npm run check` checks the content: rule IDs, links, skills and reviewer agents.
- `npm test` proves that those checks, and the scripts that the workflows run, pass good input and
  block bad input.
- `actionlint` and `zizmor --config .github/zizmor.yml .github templates/.github` check workflows.
- `mvn install` in `java/` builds the Java part and its good and bad samples.
- `npm test` in `eslint-config/` lints a good project and one file for each mistake.

## Rules

1. Run the commands for the parts you changed before saying the work is done.
2. A rule keeps its ID for life. Never reuse a retired ID.
3. A new or changed rule needs an ADR and a human decision. Propose it and stop.
4. Every automated check needs one test that passes good input and one that blocks bad input.
5. Never weaken a check to make a build pass.
6. To stop sharing a file, delete it from `shared/` and add its path to `retired` in `config.json`.
7. Write for every team: no service names, client data or secrets.
