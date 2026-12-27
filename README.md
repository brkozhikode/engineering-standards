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

## Status

| Part | State |
|---|---|
| Standards, ADRs, agent files | Done. Not yet run in the three tools |
| Maven parent and ArchUnit rules | Done. Not published |
| ESLint config | Done. Not published |
| Reusable workflows | Done. Not yet run on GitHub |
| Sync and drift check | Not started |
| Releases and onboarding guide | Not started |

Until every part exists, the "Enforced by" column in the standards describes the target. The missing
checks are in `agentic-sdlc-starter`.

**Not enforced in this proof of concept:** GOV-01. A personal GitHub account has no teams, and
authors cannot approve their own pull requests.

## Check it

You need Node 22.12 or later, with nothing to install:

```
npm run check
npm test
```

For the other parts, see [java/README.md](java/README.md) and
[eslint-config/README.md](eslint-config/README.md).
