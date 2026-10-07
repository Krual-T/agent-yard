#!/usr/bin/env bash
# One GPU per objective; identical initialization, curriculum and split matrices.
set -euo pipefail
project=${1:?project}
run=${2:?new run directory}
loss=${3:?pairwise_cost or cost_sensitive_ce}
gpu=${4:?GPU index}
case "$loss" in pairwise_cost|cost_sensitive_ce) ;; *) exit 2 ;; esac
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
cd "$project"
py="$project/.venv/bin/python"
data="$project/experiments/v1-mechanism-scenes-20261004/dataset"
matrices="$project/experiments/router-split-20261007"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
export CUDA_VISIBLE_DEVICES="$gpu" PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
step=training
trap 'printf "COST_CURRICULUM_FAILED loss=%s step=%s line=%s\n" "$loss" "$step" "$LINENO" >&2' ERR
"$py" -B -u "$code_dir/train_split_router.py" train \
    --train-matrix "$matrices/train-matrix/performance_matrix.jsonl" \
    --validation-matrix "$matrices/validation-matrix/performance_matrix.jsonl" \
    --images "$data/images" \
    --weights "$project/experiments/router-backbones-code-20261006/siglip2_b16_384.npz" \
    --loss "$loss" --curriculum quality_range --curriculum-gap .05 \
    --output "$run/router" --device cuda --batch-size 8
# Weights are selected and saved before either streaming evaluation.
for split in validation test; do
    step="evaluate_$split"
    "$py" -B -u "$code_dir/train_split_router.py" evaluate \
        --matrix "$matrices/$split-matrix/performance_matrix.jsonl" \
        --router "$run/router/router.pt" --images "$data/images" \
        --output "$run/$split" --device cuda --batch-size 8
done
step=rgb_deployment_smoke
"$py" -B -u "$code_dir/train_adapted_router.py" predict \
    --router "$run/router/router.pt" \
    --image "$data/images/DJI_20250420090916_0002_V__dark_shadow_medium.jpg" \
    --project "$project" --output "$run/smoke-predict"
printf 'COST_CURRICULUM_COMPLETE loss=%s\n' "$loss"
