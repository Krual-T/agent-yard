#!/usr/bin/env bash
# Continue only after this specific pretraining process finishes successfully.
set -euo pipefail
cd /home/tsk/projects/cyanobacteria_mae
pretrain_pid="${1:?pretraining PID required}"
tail --pid="$pretrain_pid" -f /dev/null
export NO_ALBUMENTATIONS_UPDATE=1 CUDA_VISIBLE_DEVICES=0
code=experiments/router-scene-recovery-code-20261007
pretrain=experiments/router-scene-pretrain-20261007
output=experiments/router-siglip2-scene-pairwise-20261007
.venv/bin/python -B -c 'import json; from pathlib import Path; p=Path("experiments/router-scene-pretrain-20261007"); assert json.loads((p/"protocol.json").read_text())["status"] == "success"; assert (p/"scene_encoder.pt").is_file()'
.venv/bin/python -B -u "$code/train_adapted_router.py" train \
  --kind siglip2 --loss pairwise_cost \
  --matrix experiments/router-resnet18-code-20261006/performance_matrix.jsonl \
  --images experiments/v1-mechanism-scenes-20261004/dataset/images \
  --weights experiments/router-backbones-code-20261006/siglip2_b16_384.npz \
  --encoder-init "$pretrain/scene_encoder.pt" \
  --previous-predictions experiments/router-curriculum-20261006/cv_predictions.csv \
  --project /home/tsk/projects/cyanobacteria_mae --output "$output"
.venv/bin/python -B "$code/analyze_router_selection.py" \
  --matrix experiments/router-resnet18-code-20261006/performance_matrix.jsonl \
  --predictions "$output/cv_predictions.csv" \
  --output experiments/router-selection-20261007/scene-pairwise --permutations 1000
.venv/bin/python -B "$code/evaluate_scene_router.py" \
  --checkpoint "$pretrain/scene_encoder.pt" \
  --cache "$output/frozen_prefix.pt" \
  --matrix experiments/router-resnet18-code-20261006/performance_matrix.jsonl \
  --previous-predictions experiments/router-curriculum-20261006/cv_predictions.csv \
  --output experiments/router-scene-direct-20261007
.venv/bin/python -B "$code/analyze_router_selection.py" \
  --matrix experiments/router-resnet18-code-20261006/performance_matrix.jsonl \
  --predictions experiments/router-scene-direct-20261007/cv_predictions.csv \
  --output experiments/router-selection-20261007/scene-direct --permutations 1000
.venv/bin/python -B "$code/train_adapted_router.py" predict \
  --router "$output/router.pt" \
  --image experiments/v1-mechanism-scenes-20261004/dataset/images/DJI_20250420090916_0002_V__dark_shadow_medium.jpg \
  --project /home/tsk/projects/cyanobacteria_mae --output "$output/smoke-predict"
printf 'SCENE_ROUTER_FOLLOWUP_COMPLETE\n'
