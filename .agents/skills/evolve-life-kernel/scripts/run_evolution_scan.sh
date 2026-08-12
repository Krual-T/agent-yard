#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(git -C "$SKILL_DIR" rev-parse --show-toplevel)"
TARGET_DATE="${1:-$(TZ=Asia/Shanghai date +%F)}"
STATE_ROOT="$PROJECT_ROOT/.lifekernel"
RUN_ROOT="$STATE_ROOT/runs/evolution/$TARGET_DATE"
mkdir -p "$RUN_ROOT" "$STATE_ROOT/evolution/reviews" "$STATE_ROOT/logs"
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin"
export PYTHONDONTWRITEBYTECODE=1
umask 077

for command in uv codex git flock; do
  command -v "$command" >/dev/null || { echo "missing required command: $command" >&2; exit 1; }
done

cd "$PROJECT_ROOT"
LOCK_ROOT="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
exec 9>"$LOCK_ROOT/lifekernel-evolution.lock"
flock 9

CONTEXT_PATH="$RUN_ROOT/context.json"
uv run "$SCRIPT_DIR/prepare_evolution_scan.py" --date "$TARGET_DATE" >"$CONTEXT_PATH"
REVIEW_PATH="$STATE_ROOT/evolution/reviews/$TARGET_DATE.md"
PROMPT_FILE="$SKILL_DIR/references/prompts/evolution-scan.md"
LOG_FILE="$STATE_ROOT/logs/$(date +%Y%m%dT%H%M%S%z)-evolution.log"

CODEX_ARGS=(--ephemeral --sandbox workspace-write)
if [[ "${LIFEKERNEL_EXTERNAL_SANDBOX:-}" == "systemd" ]]; then
  CODEX_ARGS=(--ephemeral --sandbox danger-full-access)
fi
{
  cat "$PROMPT_FILE"
  printf '\n\n## Runtime context JSON\n\n```json\n'
  cat "$CONTEXT_PATH"
  printf '\n```\n'
} | codex exec "${CODEX_ARGS[@]}" - 2>&1 | tee "$LOG_FILE"

uv run "$SCRIPT_DIR/validate_review.py" "$REVIEW_PATH" | tee -a "$LOG_FILE"
echo "evolution review ready: $REVIEW_PATH"
