#!/usr/bin/env bash
set -euo pipefail
rm -rf packages/protocol/src/generated
codex app-server generate-ts --experimental --out packages/protocol/src/generated
