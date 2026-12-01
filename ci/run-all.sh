#!/usr/bin/env bash
# Runs every Study Desk test suite. Used by .github/workflows/ci.yml and locally:
#   (cd ci && npm install) && CHROME=/usr/bin/google-chrome bash ci/run-all.sh [outDir]
# Needs Node 22.13+ (node:sqlite), Java 21 on PATH (or JAVA=...), and Chrome (CHROME=...).
# topic-pages uses the same JAVA variable as the java suite. If JAVA is unset, both call `java`.
set -uo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-${RUNNER_TEMP:-/tmp}/study-desk-ci}"
mkdir -p "$OUT"
export NODE_PATH="${NODE_PATH:-$PWD/ci/node_modules}"
export CHROME="${CHROME:-/usr/bin/google-chrome}"
export JAVA="${JAVA:-java}"
status=0; summary=()
run() {
  local name="$1"; shift
  echo "::group::$name"
  if "$@" 2>&1 | tee "$OUT/$name.log"; then summary+=("PASS  $name"); else summary+=("FAIL  $name"); status=1; fi
  echo "::endgroup::"
}
run backend      node --test checks/study-backend.test.mjs
run engine       node --test ui/checks/engine.test.mjs
run adapter      node --test ui/checks/adapter.test.mjs
run upgrade      node --test ui/checks/upgrade.test.mjs ui/checks/upgrade-matrix.test.mjs
run coverage     node --test ui/checks/coverage.test.mjs
run late-depth   node --test ui/checks/late-depth.test.mjs
run engagement   node --test ui/checks/engagement-real.test.mjs
run content      node --test checks/content-options.test.mjs checks/lesson-video-oembed.test.mjs
run topic-index  node --test checks/topic-index-v2.test.mjs
run topic-pages  node --test checks/topic-pages-{lld,hld,con,story,sql,java,p1,devops}.test.mjs checks/question-dedupe.test.mjs
run hld-browser  node checks/topic-pages-hld-browser.mjs
run con-browser  node checks/topic-pages-con-browser.mjs
run recall       node --test checks/recall.test.mjs
run recall-browser node checks/recall-browser.mjs "$OUT/recall"
run mock         node --test checks/mock.test.mjs
run mock-browser node checks/mock-browser.mjs "$OUT/mock"
run my-plan      node --test checks/my-plan.test.mjs
run plan-browser node checks/plan-browser.mjs "$OUT/plan"
run p1-browser   node checks/p1-browser.mjs "$OUT/p1"
run ui-nav-browser node checks/ui-nav-browser.mjs "$OUT/ui-nav"
run content-audit node checks/content-audit.mjs 1 56
run java         node checks/java-examples.mjs
run browser      node ui/checks/run-checks.mjs "$OUT/browser"
run day1-2       node ui/checks/day1-integration.mjs "$OUT/day1"
run integrated   env STUDY_SCREENSHOTS="$OUT/integrated" node checks/integrated.mjs
run qa-browser   node checks/qa-browser.mjs
echo; printf '%s\n' "${summary[@]}"
for f in "$OUT"/{backend,engine,adapter,upgrade,coverage,late-depth,engagement,content,topic-index,topic-pages,recall,mock,my-plan}.log; do printf '%s: %s\n' "$(basename "$f" .log)" "$(grep -E '^ℹ (pass|fail)' "$f" | tr '\n' ' ')"; done
for f in hld-browser con-browser recall-browser mock-browser plan-browser p1-browser ui-nav-browser content-audit java browser day1-2 integrated qa-browser; do printf '%s: %s\n' "$f" "$(grep -E 'passed|compile and run|meet the standard' "$OUT/$f.log" | tail -1)"; done
exit $status
