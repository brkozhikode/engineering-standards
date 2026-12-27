#!/usr/bin/env bash
# Commits synced changes on a new branch and opens a pull request. Needs git and gh to be signed in.
# It never changes an existing branch, and never reopens a pull request that the team closed.
# Usage: open-sync-pr.sh <service folder> <owner/repository> <version>
set -euo pipefail

cd "${1:?service folder}"
repository="${2:?owner/repository}"
version="${3:?version}"
branch="engineering-standards/$version"

if [[ -z "$(git status --porcelain)" ]]; then
  echo "$repository is up to date with $version"
  exit 0
fi

if git ls-remote --exit-code --heads origin "refs/heads/$branch" > /dev/null; then
  echo "$repository already has the branch $branch"
else
  git switch --quiet --create "$branch"
  git add --all
  git -c user.name='engineering-standards' -c user.email='engineering-standards@users.noreply.github.com' \
    commit --quiet --message "Update the engineering standards to $version"
  git push --quiet origin "$branch"
fi

if [[ "$(gh pr list --repo "$repository" --head "$branch" --state all --json number --jq length)" != 0 ]]; then
  echo "$repository already has a pull request for $version"
  exit 0
fi
gh pr create --repo "$repository" --head "$branch" \
  --title "Update the engineering standards to $version" \
  --body "Updates the shared files, and the version of the shared workflows, to $version.

These files are maintained in engineering-standards. To change one, open a pull request there.
Changes to rules can make new checks fail. Fix the code in this pull request, or raise an exception ADR."
