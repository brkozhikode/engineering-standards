# Engineering standards

One set of engineering standards for Java, Spring Boot and React teams that use GitHub Copilot,
Claude Code and Devin. This is a proof of concept.

**The idea:** instruction files guide the agent, and required checks decide what merges.

| Path | Purpose |
|---|---|
| [shared/docs/standards.md](shared/docs/standards.md) | Each rule, its reason and what enforces it |
| [docs/adr](docs/adr) | The decisions behind the rules |
| [shared](shared) | Files that are copied into every team repository |
| [java](java) | The Maven parent and the architecture rules |
| [eslint-config](eslint-config) | The UI rules as an npm package |
| [.github/workflows](.github/workflows) | The checks that every service calls |
| [templates](templates) | Starting points that teams own after the first copy |

**Start here:** [move a service onto the standards](docs/onboarding.md), or
[release a version](docs/releasing.md).

## Status

| Part | State |
|---|---|
| Standards, ADRs, agent files | Released. Not yet run in the three tools |
| Maven parent and ArchUnit rules | Released |
| ESLint config | Released |
| Reusable workflows | Released. In use by `agentic-sdlc-starter`. The mutation workflow has not run on GitHub yet |
| Sync and drift check | Released. The first sync moved `agentic-sdlc-starter` to v0.1.1 |
| Releases and onboarding guide | Done |

Until every part exists, the "Enforced by" column in the standards describes the target. The missing
checks are in `agentic-sdlc-starter`.

**Not enforced in this proof of concept:** GOV-01. A personal GitHub account has no teams, and
authors cannot approve their own pull requests.

## Sync the shared files

Setup, once:

1. Create a GitHub App with write access to contents, pull requests and workflows. Turn its webhook
   off, and install it only on the repositories of the teams.
2. In this repository, create an environment called `sync` with yourself as a required reviewer. Add
   the variable `SYNC_APP_CLIENT_ID` and the secret `SYNC_APP_PRIVATE_KEY` to it.
3. List the repositories in `teams.json` by name, without the owner: `["payments", "orders"]`.

Then run the **Sync** workflow with a release such as `v0.1.0`. To see what it would change, run it on
a local copy of a service:

```
node scripts/sync.mjs apply ../payments v0.1.0
```

## Check it

You need Node 22.12 or later, with nothing to install:

```
npm run check
npm test
```

For the other parts, see [java/README.md](java/README.md) and
[eslint-config/README.md](eslint-config/README.md).
