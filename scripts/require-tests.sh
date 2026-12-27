#!/usr/bin/env bash
# Maven succeeds when no test ran, or when a pom.xml tells it to ignore failures. This fails unless
# the matching reports have at least one test that ran, and no failures.
# Usage: require-tests.sh <folder> <surefire-reports|failsafe-reports> <report name pattern>
set -euo pipefail

ran=0
failed=0
while IFS= read -r report; do
  suite="$(grep -m1 '<testsuite ' "$report")"
  count() { sed -nE "s/.* $1=\"([0-9]+)\".*/\1/p" <<< "$suite"; }
  ran=$((ran + $(count tests) - $(count skipped)))
  failed=$((failed + $(count failures) + $(count errors)))
done < <(find "${1:?folder}" -path "*/target/${2:?report folder}/${3:?pattern}")

if [[ $ran -eq 0 ]]; then
  echo "No test ran for $3 in $2. The check did not happen."
  exit 1
fi
if [[ $failed -ne 0 ]]; then
  echo "$failed test(s) failed for $3 in $2, but Maven did not stop."
  exit 1
fi
echo "$ran test(s) ran for $3"
