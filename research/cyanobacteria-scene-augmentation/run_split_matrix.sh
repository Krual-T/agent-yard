#!/usr/bin/env bash
# Produce full augmented train supervision; test is invoked only after router selection.
set -euo pipefail
project=${1:?project}
output=${2:?output}
split=${3:?train or test}
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
cd "$project"
data="$project/experiments/v1-mechanism-scenes-20261004/dataset"
py="$project/.venv/bin/python"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
case "$split" in
    train) models=(dark_shadow low_contrast glare_wave) ;;
    test) models=(dark_shadow low_contrast glare_wave pooled) ;;
    *) exit 2 ;;
esac
mkdir -p "$output/evals"
run_lane() {
    export CUDA_VISIBLE_DEVICES=$1
    shift
    for model in "$@"; do
        "$py" -B -u "$project/scripts/evaluate_segmentation.py" \
            --dataset-root "$data" --image-dir images --mask-dir masks \
            --checkpoint "$project/checkpoints/exp-20261004-v1-mechanism-$model/best.pt" \
            --eval-list "$data/splits/$split-all.txt" \
            --output-dir "$output/evals/$model" --batch-size 2 --workers 4 --device cuda \
            --split-role exploratory --checkpoint-role "fixed mechanism $model best" \
            --evaluation-role "V1 augmented $split frozen expert matrix" \
            --scientific-note "Exact split checked against dataset samples.jsonl. Train scores are in-sample supervision. Test is evaluation only, after router checkpoint selection."
    done
}
if [[ "${4:-}" == --lane ]]; then
    shift 4
    run_lane "$@"
    exit 0
fi
lane0=; lane1=
cleanup() {
    local result=$?
    trap - EXIT INT TERM HUP
    if (( result != 0 )); then
        # Each setsid child owns an isolated group, including Python workers.
        for lane in "$lane0" "$lane1"; do
            if [[ -n "$lane" ]]; then kill -TERM -- "-$lane" 2>/dev/null || true; fi
        done
        wait "$lane0" 2>/dev/null || true
        wait "$lane1" 2>/dev/null || true
    fi
    exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
setsid bash "$code_dir/run_split_matrix.sh" "$project" "$output" "$split" --lane 0 dark_shadow glare_wave > "$output/gpu0.log" 2>&1 &
lane0=$!
if [[ "$split" == train ]]; then
    setsid bash "$code_dir/run_split_matrix.sh" "$project" "$output" "$split" --lane 1 low_contrast > "$output/gpu1.log" 2>&1 &
else
    setsid bash "$code_dir/run_split_matrix.sh" "$project" "$output" "$split" --lane 1 low_contrast pooled > "$output/gpu1.log" 2>&1 &
fi
lane1=$!
# Detect either lane failing without waiting for the other lane to finish first.
wait -n "$lane0" "$lane1"
wait "$lane0"
wait "$lane1"
"$py" -B "$code_dir/build_router_matrix.py" --input-dir "$output/evals" \
    --output-dir "$output" --split "$split" --models "${models[@]}" \
    --nested-input --samples "$data/samples.jsonl"
printf 'SPLIT_MATRIX_COMPLETE %s\n' "$split"
