#!/usr/bin/env bash
set -uo pipefail

project=$1
experiment=$2
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
py="$project/.venv/bin/python"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1

run_lane() {
    export CUDA_VISIBLE_DEVICES=$1
    shift
    for recipe in "$@"; do
        "$py" -B -u "$code_dir/expert_pilot.py" train --project "$project" --experiment "$experiment" --recipe "$recipe" --epochs 8 || return $?
        "$py" -B -u "$project/scripts/evaluate_segmentation.py" \
            --dataset-root "$project/data/蓝藻-分割/v1/dataset" --image-dir images --mask-dir masks \
            --checkpoint "$project/checkpoints/exp-20261002-v1-scene-$recipe-r1/best.pt" \
            --eval-list "$project/splits/v1-date-group-s42/val.txt" \
            --output-dir "$experiment/evals/$recipe" --batch-size 2 --workers 6 --device cuda \
            --split-role validation --checkpoint-role "scene pilot $recipe" \
            --evaluation-role 'unaugmented real validation' || return $?
    done
}

run_lane 0 control lowcontrast > "$experiment/gpu0.log" 2>&1 &
lane0=$!
run_lane 1 waterpatch > "$experiment/gpu1.log" 2>&1 &
lane1=$!
wait "$lane0"
status0=$?
wait "$lane1"
status1=$?
if (( status0 != 0 || status1 != 0 )); then
    printf 'Pilot failed: gpu0=%s gpu1=%s\n' "$status0" "$status1"
    exit 1
fi
"$py" -B "$code_dir/summarize_experts.py" \
    --scene-index "$project/docs/analysis/v1-scene-index/scene_index.csv" \
    --baseline "$project/docs/analysis/v1-date-s42-augmentation-evals/gamma/per_image_metrics.csv" \
    --eval "control=$experiment/evals/control/per_image_metrics.csv" \
    --eval "lowcontrast=$experiment/evals/lowcontrast/per_image_metrics.csv" \
    --eval "waterpatch=$experiment/evals/waterpatch/per_image_metrics.csv" \
    --output "$experiment/comparison"
