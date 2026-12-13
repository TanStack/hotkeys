#!/usr/bin/env bash
# One repetition of a suite. Rotate the order across models and tasks.
set -eu
cd "$(dirname "$0")/.."
trial=${1:?Supply a new positive trial number}
[[ "$trial" =~ ^[1-9][0-9]*$ ]] || exit 2
suite=${2:-advanced}
mode=usage
if [[ "$suite" == adoption ]]; then mode=adoption; fi
names=$(node --input-type=module -e '
  import { suites } from "./evals/playground.mjs"
  const tasks = suites.get(process.argv[1])
  if (!tasks) throw Error("Choose " + [...suites.keys()].join(", "))
  console.log(tasks.join(" "))
' "$suite")
read -r -a tasks <<< "$names"
run_model() {
  local model=$1 order=$2 task offset
  local arms=(none discovery current revised)
  if [[ -n "${3:-}" ]]; then arms=("$3"); fi
  for task in "${tasks[@]}"; do
    for ((offset = 0; offset < ${#arms[@]}; offset++)); do
      node evals/playground.mjs "$task" "${arms[(trial + order + offset - 1) % ${#arms[@]}]}" "$model" "$trial" "$mode"
    done
    order=$((order + 1))
  done
}
run_model opus 0 "${3:-}" &
opus=$!
run_model sonnet 1 "${3:-}" &
sonnet=$!
run_model haiku 2 "${3:-}" &
haiku=$!
status=0
for pid in "$opus" "$sonnet" "$haiku"; do
  wait "$pid" || status=1
done
exit "$status"
