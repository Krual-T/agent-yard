#!/usr/bin/env bash
set -uo pipefail
project=$1
data=$2
output=$3
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
py="$project/.venv/bin/python"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
mkdir -p "$output" || exit $?
CUDA_VISIBLE_DEVICES=0 "$py" -B -u "$code_dir/evaluate_scene_matrix.py" evaluate \
    --project "$project" --data "$data" --output "$output" --models pooled dark_shadow > "$output/gpu0.log" 2>&1 &
lane0=$!
CUDA_VISIBLE_DEVICES=1 "$py" -B -u "$code_dir/evaluate_scene_matrix.py" evaluate \
    --project "$project" --data "$data" --output "$output" --models low_contrast glare_wave > "$output/gpu1.log" 2>&1 &
lane1=$!
wait "$lane0"
status0=$?
wait "$lane1"
status1=$?
if (( status0 != 0 || status1 != 0 )); then
    printf 'Evaluation failed: gpu0=%s gpu1=%s\n' "$status0" "$status1" >&2
    exit 1
fi
"$py" -B -u "$code_dir/evaluate_scene_matrix.py" summarize --project "$project" --data "$data" --output "$output"
