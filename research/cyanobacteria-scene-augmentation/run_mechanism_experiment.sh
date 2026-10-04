#!/usr/bin/env bash
# Detached entry: finish the full dataset before starting either GPU lane.
set -euo pipefail
project=$1
experiment=$2
code_dir=$(cd -- "$(dirname -- "$0")" && pwd)
export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
"$project/.venv/bin/python" -B -u "$code_dir/build_mechanism_datasets.py" \
    --project "$project" --experiment "$experiment" --workers 16 \
    > "$experiment.build.log" 2>&1
exec bash "$code_dir/run_mechanism_training.sh" "$project" "$experiment" \
    > "$experiment/supervisor.log" 2>&1
