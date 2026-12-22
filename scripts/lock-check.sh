#!/usr/bin/env bash
# 비밀번호 잠금이 풀리지 않았는지 본다 (2026-12-22) — push 마다 .github/workflows/lock-check.yml 이 돌린다.
set -euo pipefail
cd "$(dirname "$0")/.."
bad=0; fail() { echo "::error::$1"; bad=1; }
[ -z "$(git ls-files ai-trade-arena)" ] || fail "ai-trade-arena/ 에 잠기지 않은 웹앱 파일이 있다 — scripts/lock-web.mjs 로 넣을 것"
extra=$(git ls-files self-effect | grep -vE '^self-effect/((privacy|terms)(-en)?\.html|css/style\.css|js/(analytics|env)\.js)$' || true)
[ -z "$extra" ] || fail "self-effect/ 에 잠기지 않은 파일이 있다: $extra"
leak=$(git grep -lE 'releases/(download|latest)|\]\.url' -- _includes _layouts index.md install '*/index.md' || true)
[ -z "$leak" ] || fail "페이지에 설치 파일 주소가 나갈 수 있다: $leak"
[ "$bad" = 0 ] && echo "잠금 이상 없음"
exit "$bad"
