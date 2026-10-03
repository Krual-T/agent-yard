#!/usr/bin/env bash
set -uo pipefail
project=$1
experiment=$2
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
py="$project/.venv/bin/python"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1

run_lane() {
    export CUDA_VISIBLE_DEVICES=$1
    shift
    local model
    for model in "$@"; do
        "$py" -B -u "$code_dir/train_matched_scenes.py" train --project "$project" --experiment "$experiment" --model "$model" || return $?
        "$py" -B -u "$project/scripts/evaluate_segmentation.py" \
            --dataset-root "$experiment/dataset" --image-dir images --mask-dir masks \
            --checkpoint "$project/checkpoints/exp-20261003-v1-matched-$model/best.pt" \
            --eval-list "$experiment/dataset/splits/validation-all.txt" \
            --output-dir "$experiment/evals/$model" --batch-size 2 --workers 6 --device cuda \
            --split-role exploratory --checkpoint-role "matched budget $model best" \
            --evaluation-role 'common V1 augmented validation cross-scene comparison' \
            --scientific-note 'Validation only; expert-selected validation is a scene subset of this common list; fixed source/date isolation verified in protocol. No test inference.' || return $?
    done
}
run_lane 0 pooled low_contrast > "$experiment/gpu0.log" 2>&1 &
lane0=$!
run_lane 1 dark_shadow glare_wave > "$experiment/gpu1.log" 2>&1 &
lane1=$!
wait "$lane0"
status0=$?
wait "$lane1"
status1=$?
if (( status0 != 0 || status1 != 0 )); then
    printf 'Matched training failed: gpu0=%s gpu1=%s\n' "$status0" "$status1" >&2
    exit 1
fi
"$py" -B -u "$code_dir/summarize_matched_scenes.py" --experiment "$experiment"
