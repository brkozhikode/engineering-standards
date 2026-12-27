# Engineering standards

One set of engineering standards for Java, Spring Boot and React teams that use GitHub Copilot,
Claude Code and Devin. This is a proof of concept.

**The idea:** instruction files guide the agent, and required checks decide what merges.

| Path | Purpose |
|---|---|
| [shared/docs/standards.md](shared/docs/standards.md) | Each rule, its reason and what enforces it |
| [docs/adr](docs/adr) | The decisions behind the rules |
| [shared](shared) | Files that are copied into every team repository |
| [templates](templates) | Starting points that teams own after the first copy |

## Status

| Part | State |
|---|---|
| Standards, ADRs, agent files | Done. Not yet run in the three tools |
| Maven parent and ArchUnit rules | Not started |
| ESLint config | Not started |
| Reusable workflows | Not started |
| Sync and drift check | Not started |
| Releases and onboarding guide | Not started |

Until these parts exist, the "Enforced by" column in the standards describes the target. The checks
themselves are in `agentic-sdlc-starter`.

**Not enforced in this proof of concept:** GOV-01. A personal GitHub account has no teams, and
authors cannot approve their own pull requests.

## Check it

You need Node 22.12 or later. There is nothing to install.

```
npm run check
npm test
```
