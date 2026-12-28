#!/usr/bin/env bash
# Reproducible benchmark comparing btok against cloc, tokei, scc, and repomix (when installed).
set -euo pipefail

TARGET="${1:-.}"
BTOK="${BTOK_BIN:-./target/btok}"

echo "Benchmark target: $TARGET"
echo "-----------------------------------------"

run_bench() {
  local label="$1"
  shift
  if ! command -v "$1" >/dev/null 2>&1 && [[ ! -x "$1" ]]; then
    echo "[$label] skipped (not installed)"
    return
  fi
  local t0 t1 ms
  t0=$(date +%s%N)
  "$@" >/dev/null 2>&1 || true
  t1=$(date +%s%N)
  ms=$(( (t1 - t0) / 1000000 ))
  printf "%-18s %6d ms\n" "$label" "$ms"
}

run_bench "btok (~est)" "$BTOK" "$TARGET"
run_bench "btok (--tracked)" "$BTOK" --tracked "$TARGET"
run_bench "tokei" tokei "$TARGET"
run_bench "scc" scc "$TARGET"
run_bench "cloc" cloc "$TARGET"
run_bench "repomix" repomix --no-files "$TARGET"
