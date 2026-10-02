#!/usr/bin/env bash
set -uo pipefail

if (( $# != 3 )); then
    printf 'Usage: bash %s PROJECT DATA_ROOT EXPERIMENT_ROOT\n' "$0" >&2
    exit 2
fi

project=$(cd -- "$1" && pwd) || exit $?
data_root=$(cd -- "$2" && pwd) || exit $?
experiment=$3
code_dir=$(cd -- "$(dirname -- "$0")" && pwd) || exit $?
py="$project/.venv/bin/python"
split_dir="$project/splits/v1-date-group-s42"
init_weights="$project/checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1

# The dataset builder owns full validation; only accept its completed manifest.
"$py" -B - "$data_root/manifest.json" <<'PY' || exit $?
import json
import sys

with open(sys.argv[1], encoding="utf-8") as stream:
    manifest = json.load(stream)
if not isinstance(manifest, dict) or manifest.get("status") != "complete":
    raise SystemExit("DATA_ROOT/manifest.json must have status=complete")
PY

mkdir -p -- "$experiment/evals" || exit $?

run_lane() {
    export CUDA_VISIBLE_DEVICES=$1
    shift
    local scene scene_root checkpoint_dir
    for scene in "$@"; do
        scene_root="$data_root/$scene"
        checkpoint_dir="$project/checkpoints/exp-20261002-three-scenes-v1-$scene"
        printf 'Training %s on GPU %s\n' "$scene" "$CUDA_VISIBLE_DEVICES"
        "$py" -B -u -m cyanobacteria_mae.train_segmentation \
            --dataset-root "$scene_root" --image-dir images --mask-dir masks \
            --train-list "$scene_root/splits/train.txt" \
            --val-list "$split_dir/val.txt" --test-list "$split_dir/test.txt" \
            --checkpoint-dir "$checkpoint_dir" --init-weights "$init_weights" \
            --encoder mit_b3 --encoder-weights none \
            --batch-size 2 --grad-accum-steps 4 --crop-size 896 --resize-shorter-side 1536 \
            --workers 6 --seed 42 --augmentation-profile geometry \
            --epochs 60 --early-stop-patience 12 --freeze-epochs 0 --warmup-epochs 1 \
            --encoder-lr 3e-5 --head-lr 3e-5 --weight-decay .01 \
            --selection-metric foreground_iou --skip-onnx || return $?

        printf 'Evaluating %s on real validation\n' "$scene"
        "$py" -B -u "$project/scripts/evaluate_segmentation.py" \
            --dataset-root "$scene_root" --image-dir images --mask-dir masks \
            --checkpoint "$checkpoint_dir/best.pt" \
            --eval-list "$split_dir/val.txt" \
            --output-dir "$experiment/evals/$scene" \
            --batch-size 2 --workers 6 --device cuda \
            --split-role validation --checkpoint-role "scene expert $scene" \
            --evaluation-role 'unaugmented real validation' || return $?
    done
}

run_lane 0 dark_shadow glare_wave > "$experiment/gpu0.log" 2>&1 &
lane0=$!
run_lane 1 low_contrast > "$experiment/gpu1.log" 2>&1 &
lane1=$!
wait "$lane0"
status0=$?
wait "$lane1"
status1=$?
if (( status0 != 0 || status1 != 0 )); then
    printf 'Three-scene training/evaluation failed: gpu0=%s gpu1=%s; logs: %s/gpu{0,1}.log\n' \
        "$status0" "$status1" "$experiment" >&2
    exit 1
fi

# Reuse the existing E0 evaluation; summarize only after both lanes succeed.
"$py" -B "$code_dir/summarize_experts.py" \
    --scene-index "$project/docs/analysis/v1-scene-index/scene_index.csv" \
    --baseline "$project/docs/analysis/v1-date-s42-augmentation-evals/gamma/per_image_metrics.csv" \
    --eval "dark_shadow=$experiment/evals/dark_shadow/per_image_metrics.csv" \
    --eval "low_contrast=$experiment/evals/low_contrast/per_image_metrics.csv" \
    --eval "glare_wave=$experiment/evals/glare_wave/per_image_metrics.csv" \
    --output "$experiment/comparison"
