#!/usr/bin/env bash
# Finish the already-started train matrix, fit once, then evaluate held-out test.
set -euo pipefail
project=${1:?project}
run=${2:?run directory}
matrix_pid=${3:?train matrix process PID}
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
cd "$project"
py="$project/.venv/bin/python"
data="$project/experiments/v1-mechanism-scenes-20261004/dataset"
scene="$project/experiments/router-scene-pretrain-20261007/scene_encoder.pt"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
export CUDA_VISIBLE_DEVICES=0 PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
step=waiting_train_matrix
trap 'printf "SPLIT_ROUTER_FAILED step=%s line=%s\n" "$step" "$LINENO" >&2' ERR
tail --pid="$matrix_pid" -f /dev/null
test -s "$run/train-matrix/performance_matrix.jsonl"
test -s "$run/train-matrix/summary.json"
step=training_router
"$py" -B -u "$code_dir/train_split_router.py" train \
    --train-matrix "$run/train-matrix/performance_matrix.jsonl" \
    --validation-matrix "$run/validation-matrix/performance_matrix.jsonl" \
    --images "$data/images" \
    --weights "$project/experiments/router-backbones-code-20261006/siglip2_b16_384.npz" \
    --encoder-init "$scene" --output "$run/router" --device cuda --batch-size 8
step=validation_comparison
for method in performance scene_direct; do
    router="$run/router/router.pt"
    if [[ "$method" == scene_direct ]]; then router="$scene"; fi
    "$py" -B -u "$code_dir/train_split_router.py" evaluate \
        --matrix "$run/validation-matrix/performance_matrix.jsonl" --router "$router" \
        --images "$data/images" --output "$run/validation-$method" --device cuda --batch-size 8
done
# All checkpoint selection is complete before test expert scores are generated.
step=test_matrix
bash "$code_dir/run_split_matrix.sh" "$project" "$run/test-matrix" test
step=test_comparison
for method in performance scene_direct; do
    router="$run/router/router.pt"
    if [[ "$method" == scene_direct ]]; then router="$scene"; fi
    "$py" -B -u "$code_dir/train_split_router.py" evaluate \
        --matrix "$run/test-matrix/performance_matrix.jsonl" --router "$router" \
        --images "$data/images" --output "$run/test-$method" --device cuda --batch-size 8
done
step=selection_analysis
for split in validation test; do
    for method in performance scene_direct; do
        "$py" -B "$code_dir/analyze_router_selection.py" \
            --matrix "$run/$split-matrix/performance_matrix.jsonl" \
            --predictions "$run/$split-$method/predictions.csv" \
            --output "$run/selection/$split-$method" --permutations 1000
    done
done
step=rgb_deployment_smoke
"$py" -B -u "$code_dir/train_adapted_router.py" predict \
    --router "$run/router/router.pt" \
    --image "$data/images/DJI_20250420090916_0002_V__dark_shadow_medium.jpg" \
    --project "$project" --output "$run/smoke-predict"
printf 'SPLIT_ROUTER_COMPLETE\n'
