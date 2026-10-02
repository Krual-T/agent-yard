#!/usr/bin/env bash
set -euo pipefail
project=$1
data_root=$2
experiment=$3
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
py="$project/.venv/bin/python"
split_dir="$project/splits/v1-date-group-s42"
checkpoint="$project/checkpoints/exp-20261002-three-scenes-v1-pooled"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export CUDA_VISIBLE_DEVICES=0 HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
"$py" -B - "$data_root/manifest.json" <<'PY'
import json, sys
from pathlib import Path
d = json.loads(Path(sys.argv[1]).read_text())
assert d["status"] == "complete" and Path(d["source_dataset"]).parts[-2:] == ("v1", "dataset")
PY
"$py" -B -u -m cyanobacteria_mae.train_segmentation \
    --dataset-root "$data_root" --image-dir images --mask-dir masks \
    --train-list "$data_root/splits/train.txt" --val-list "$split_dir/val.txt" --test-list "$split_dir/test.txt" \
    --checkpoint-dir "$checkpoint" --init-weights "$project/checkpoints/exp-20260828-v1-date-s42-gamma-r1/best.pt" \
    --encoder mit_b3 --encoder-weights none \
    --batch-size 2 --grad-accum-steps 4 --crop-size 896 --resize-shorter-side 1536 \
    --workers 6 --seed 42 --augmentation-profile geometry \
    --epochs 60 --early-stop-patience 12 --freeze-epochs 0 --warmup-epochs 1 \
    --encoder-lr 3e-5 --head-lr 3e-5 --weight-decay .01 \
    --selection-metric foreground_iou --skip-onnx
"$py" -B -u "$project/scripts/evaluate_segmentation.py" \
    --dataset-root "$data_root" --image-dir images --mask-dir masks \
    --checkpoint "$checkpoint/best.pt" --eval-list "$split_dir/val.txt" \
    --output-dir "$experiment/evals/pooled" --batch-size 2 --workers 6 --device cuda \
    --split-role validation --checkpoint-role 'pooled V1 generalist baseline' \
    --evaluation-role 'unaugmented real validation'
"$py" -B "$code_dir/summarize_experts.py" \
    --scene-index "$project/docs/analysis/v1-scene-index/scene_index.csv" \
    --baseline-name pooled --baseline "$experiment/evals/pooled/per_image_metrics.csv" \
    --eval "E0=$project/docs/analysis/v1-date-s42-augmentation-evals/gamma/per_image_metrics.csv" \
    --eval "dark_shadow=$experiment/evals/dark_shadow/per_image_metrics.csv" \
    --eval "low_contrast=$experiment/evals/low_contrast/per_image_metrics.csv" \
    --eval "glare_wave=$experiment/evals/glare_wave/per_image_metrics.csv" \
    --output "$experiment/comparison-pooled"
