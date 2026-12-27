#!/usr/bin/env bash
# DB-01: migrations on the base branch never change. DB-03: every engine has every migration.
# Run it from the root of the service.
# Usage: check-migrations.sh <migration folder> <"engine engine ..."> [base ref]
set -euo pipefail

root="${1:?migration folder}"
read -ra engines <<< "${2:?engines}"
base="${3:-origin/main}"
failed=0

fail() {
  echo "$1"
  failed=1
}

if [[ "$base" =~ ^0+$ ]]; then
  echo "First push: there is no earlier history to compare with"
else
  merge_base="$(git merge-base "$base" HEAD)"
  changed="$(git diff --no-renames --name-only --diff-filter=MDT "$merge_base" -- "$root")"
  [[ -z "$changed" ]] || fail "DB-01: these migrations are already released and must not change:
$changed"
fi

names="$(find "$root" -name '*.sql' -exec basename {} \; | sort -u)"
[[ -n "$names" ]] || fail "No migrations in $root"
while IFS= read -r name; do
  for engine in "${engines[@]}"; do
    [[ -z "$name" || -f "$root/$engine/$name" ]] || fail "DB-03: $name is missing for $engine"
  done
done <<< "$names"

for folder in "$root"/*/; do
  engine="$(basename "$folder")"
  [[ " ${engines[*]} " == *" $engine "* ]] || fail "DB-03: $engine has migrations but is not in the engines that CI tests"
done

[[ $failed -eq 0 ]] && echo "Migrations OK"
exit "$failed"
