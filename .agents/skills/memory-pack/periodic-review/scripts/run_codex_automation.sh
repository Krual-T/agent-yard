#!/usr/bin/env bash
set -euo pipefail

PERIOD="${1:-}"
TARGET="${2:-}"
case "$PERIOD" in
  day|week|month|year) ;;
  *) echo "usage: $0 day|week|month|year [target]" >&2; exit 2 ;;
esac

# The legacy noninteractive runner cannot host the new user-led conversation.
if [[ "$PERIOD" == "day" && ( -z "$TARGET" || "$TARGET" > "2026-10-01" ) ]]; then
  echo "Evening daily reviews run through .agents/automations/report-day.md in the App; this runner only supports historical daily targets." >&2
  exit 2
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(git -C "$SKILL_DIR" rev-parse --show-toplevel)"
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin"
export LIFEKERNEL_LARK_PROFILE="work-report"
export PYTHONDONTWRITEBYTECODE=1
umask 077

for command in uv codex git flock; do
  command -v "$command" >/dev/null || { echo "missing required command: $command" >&2; exit 1; }
done
if [[ "$PERIOD" == "day" ]]; then
  command -v lark-cli >/dev/null || { echo "missing required command: lark-cli" >&2; exit 1; }
fi

cd "$PROJECT_ROOT"
LOCK_ROOT="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
LOCK_FILE="$LOCK_ROOT/lifekernel-report.lock"
exec 9>"$LOCK_FILE"
flock 9

REPORT_STATUS="$(git status --porcelain=v1 --untracked-files=all -- wiki/journal)"
if [[ -n "$REPORT_STATUS" ]]; then
  echo "report scope is not clean; refusing to mix runs:" >&2
  printf '%s\n' "$REPORT_STATUS" >&2
  exit 1
fi
START_HEAD="$(git rev-parse HEAD)"

if [[ "$PERIOD" == "day" ]]; then
  COLLECT_ARGS=(--prepare)
  [[ -n "$TARGET" ]] && COLLECT_ARGS+=(--date "$TARGET")
  RUNTIME_CONTEXT="$(uv run "$SCRIPT_DIR/collect_day.py" "${COLLECT_ARGS[@]}")"
else
  PREPARE_ARGS=(--period "$PERIOD")
  [[ -n "$TARGET" ]] && PREPARE_ARGS+=(--target "$TARGET")
  RUNTIME_CONTEXT="$(uv run "$SCRIPT_DIR/prepare_period.py" "${PREPARE_ARGS[@]}")"
fi

OUTPUT_PATHS="$(
  printf '%s' "$RUNTIME_CONTEXT" |
    uv run python -c 'import json, sys; value = json.load(sys.stdin); print(value["facts_output"]); print(value["analysis_output"])'
)"
mapfile -t EXPECTED_OUTPUTS <<<"$OUTPUT_PATHS"
if [[ "${#EXPECTED_OUTPUTS[@]}" -ne 2 ]]; then
  echo "runtime context did not provide exactly two output paths" >&2
  exit 1
fi

PROMPT_FILE="$SKILL_DIR/references/prompts/$PERIOD.md"
REVIEW_TMP_ROOT="$(uv run python -c 'import sys; sys.path.insert(0, sys.argv[1]); from daily_storage import TMP_ROOT; print(TMP_ROOT)' "$SCRIPT_DIR")"
LOG_DIR="$PROJECT_ROOT/$REVIEW_TMP_ROOT/automation-logs"
mkdir -p "$LOG_DIR"
LOG_FILE="$LOG_DIR/$(date +%Y%m%dT%H%M%S%z)-$PERIOD.log"

CODEX_ARGS=(--sandbox workspace-write)
if [[ "${LIFEKERNEL_EXTERNAL_SANDBOX:-}" == "systemd" ]]; then
  CODEX_ARGS=(--ephemeral --sandbox danger-full-access)
fi

{
  cat "$PROMPT_FILE"
  printf '\n\n## Runtime context JSON\n\n```json\n%s\n```\n' "$RUNTIME_CONTEXT"
} | codex exec "${CODEX_ARGS[@]}" - 2>&1 | tee "$LOG_FILE"

for output in "${EXPECTED_OUTPUTS[@]}"; do
  [[ -s "$output" ]] || { echo "missing generated output: $output" >&2; exit 1; }
done
uv run "$SCRIPT_DIR/validate_bundle.py" 2>&1 | tee -a "$LOG_FILE"

if [[ "$(git rev-parse HEAD)" == "$START_HEAD" ]]; then
  echo "report Agent did not create a Git commit" >&2
  exit 1
fi
REPORT_STATUS="$(git status --porcelain=v1 --untracked-files=all -- wiki/journal)"
if [[ -n "$REPORT_STATUS" ]]; then
  echo "report Agent left uncommitted files in wiki/journal:" >&2
  printf '%s\n' "$REPORT_STATUS" >&2
  exit 1
fi
