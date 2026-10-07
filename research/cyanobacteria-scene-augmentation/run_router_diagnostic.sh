#!/usr/bin/env bash
# Common start, sequential jobs per GPU, shared read-only prefix cache.
set -euo pipefail
project=${1:?project}
run=${2:?run}
mode=${3:-all}
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
cd "$project"
py="$project/.venv/bin/python"
cache="$project/experiments/router-cost-curriculum-20261007/pairwise/router"
export PYTHONPATH="$project/src${PYTHONPATH:+:$PYTHONPATH}"
export HF_HUB_OFFLINE=1 NO_ALBUMENTATIONS_UPDATE=1 PYTHONHASHSEED=42
export OMP_NUM_THREADS=4 OPENBLAS_NUM_THREADS=1
export PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
if [[ "$mode" == worker ]]; then
    export CUDA_VISIBLE_DEVICES=${4:?GPU}
    shift 4
    for variant in "$@"; do
        "$py" -B -u "$code_dir/train_router_diagnostic.py" branch \
            --project "$project" --cache-run "$cache" --common "$run/common/common.pt" \
            --variant "$variant" --epochs 12 --output "$run/$variant"
        "$py" -B -u "$code_dir/train_split_router.py" evaluate \
            --matrix "$project/experiments/router-split-20261007/validation-matrix/performance_matrix.jsonl" \
            --router "$run/$variant/router.pt" \
            --images "$project/experiments/v1-mechanism-scenes-20261004/dataset/images" \
            --output "$run/$variant/validation-rgb" --batch-size 8
    done
    exit
fi
test "$mode" = all
test -s "$run/common/common.pt"
pids=()
cleanup() {
    for pid in "${pids[@]}"; do
        if kill -0 "$pid" 2>/dev/null; then kill -TERM -- "-$pid" 2>/dev/null || true; fi
    done
}
trap 'cleanup; printf "ROUTER_DIAGNOSTIC_FAILED\n" >&2' ERR
trap 'cleanup; exit 130' INT TERM
setsid bash "$0" "$project" "$run" worker 0 frozen original_lr > "$run/gpu0.log" 2>&1 &
pids+=("$!")
setsid bash "$0" "$project" "$run" worker 1 low_lr > "$run/gpu1.log" 2>&1 &
pids+=("$!")
wait -n "${pids[@]}"
wait "${pids[0]}"
wait "${pids[1]}"
"$py" -B "$code_dir/plot_router_diagnostic.py" --run "$run"
printf 'ROUTER_DIAGNOSTIC_COMPLETE\n'
