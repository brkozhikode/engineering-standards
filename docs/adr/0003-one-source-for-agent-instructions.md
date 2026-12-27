# 0003. One source of agent instructions for three tools

- Status: accepted, 2026-12-27
- Rules: GOV-01

## Context

Teams use GitHub Copilot, Claude Code and Devin. Three copies of the same guidance would drift
apart. The tools share some file formats, but not all of them.

## Decision

| Content | Location | Copilot | Claude Code | Devin |
|---|---|---|---|---|
| Rules | `AGENTS.md` | Reads it | Through `CLAUDE.md` | Reads it |
| Procedures | `.claude/skills/` | Reads it | Reads it | Reads it |
| Reviewer | One checklist in the `review-changes` skill | `.github/agents/` | `.claude/agents/` | `.devin/agents/` |

- Each reviewer file is a thin wrapper that points to the checklist. A test keeps them the same.
- Reviewers get no shell, so that "reads only" is a fact and not a request. The calling agent saves
  the diff to `.review/changes.diff` first.
- Instructions guide an agent. They are not a control: required checks and human approval are.

## Consequences

- Devin's custom subagents are experimental and documented for its CLI. Elsewhere in Devin, use the
  `review-changes` skill in a new session.
- Copilot and Devin both list `.claude/skills` as a supported location, but Devin recommends
  `.agents/skills`. If either tool drops it, we move the folder in one release.
