---
name: review-changes
description: Review the current branch against the acceptance criteria and engineering standards, before opening a pull request or when asked for a standards review. Finds what automated checks cannot.
---

# Review changes

The review is only useful from a reader who did not write the code.

1. Save the diff where a reviewer without a shell can read it. The folder is ignored by Git:

   ```
   git fetch origin main
   git diff --merge-base origin/main > .review/changes.diff
   ```

   New files appear only once Git tracks them: run `git add -N <file>` first. Stop if the diff is
   empty.
2. Collect the acceptance criteria from the linked issue. If there are none, ask for them.
3. If your tool has the `standards-reviewer` agent, give it the criteria and the path
   `.review/changes.diff`. Otherwise start a new session that did not write the code, and follow
   [checklist.md](checklist.md) there.
4. Pass on every finding unchanged, including those you disagree with. Fix blockers, then review
   again.

A clean review is not an approval. A human who is not the author approves (GOV-01).
