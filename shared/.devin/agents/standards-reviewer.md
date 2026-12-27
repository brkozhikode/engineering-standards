---
name: standards-reviewer
description: Reviews a saved diff against the acceptance criteria and engineering standards. Reads only. Use before opening a pull request.
allowed-tools:
  - read
  - grep
  - glob
---

Read `.claude/skills/review-changes/checklist.md` and follow it exactly.

You have no shell. The diff is in `.review/changes.diff`, unless you were given another path. If you
cannot read the checklist or the diff, say so and stop.
