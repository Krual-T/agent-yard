#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(git -C "$SKILL_DIR" rev-parse --show-toplevel)"
TARGET_DATE="${1:-$(TZ=Asia/Shanghai date +%F)}"
STATE_ROOT="$PROJECT_ROOT/.lifekernel"
RUN_ROOT="$STATE_ROOT/runs/command-center/$TARGET_DATE"
mkdir -p "$RUN_ROOT" "$STATE_ROOT/briefings" "$STATE_ROOT/logs"
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:/usr/local/bin:/usr/bin:/bin"
export PYTHONDONTWRITEBYTECODE=1
umask 077

for command in uv codex lark-cli git flock; do
  command -v "$command" >/dev/null || { echo "missing required command: $command" >&2; exit 1; }
done

cd "$PROJECT_ROOT"
LOCK_ROOT="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}"
exec 9>"$LOCK_ROOT/lifekernel-command-center.lock"
flock 9

ACCOUNT_ARGS=(--accounts "$PROJECT_ROOT/feishu/身份/accounts.yaml")
if [[ -n "${LIFEKERNEL_ASSISTANT_ACCOUNT:-}" ]]; then
  ACCOUNT_ARGS+=(--account "$LIFEKERNEL_ASSISTANT_ACCOUNT")
fi
ACCOUNT_JSON="$(uv run "$SCRIPT_DIR/resolve_account.py" "${ACCOUNT_ARGS[@]}")"
PROFILE="$(printf '%s' "$ACCOUNT_JSON" | uv run python -c 'import json,sys; print(json.load(sys.stdin)["profile"])')"
OPEN_ID="$(printf '%s' "$ACCOUNT_JSON" | uv run python -c 'import json,sys; print(json.load(sys.stdin)["open_id"])')"

AGENDA_PATH="$RUN_ROOT/agenda.json"
TASKS_PATH="$RUN_ROOT/tasks.json"
if ! lark-cli --profile "$PROFILE" calendar +agenda --as user \
  --start "$TARGET_DATE" --end "$TARGET_DATE" --format json >"$AGENDA_PATH" 2>"$RUN_ROOT/agenda.err"; then
  printf '{"ok":false,"error":"agenda query failed"}\n' >"$AGENDA_PATH"
fi
if ! lark-cli --profile "$PROFILE" task +get-my-tasks --as user \
  --complete=false --due-end "$TARGET_DATE" --format json >"$TASKS_PATH" 2>"$RUN_ROOT/tasks.err"; then
  printf '{"ok":false,"error":"task query failed"}\n' >"$TASKS_PATH"
fi

CONTEXT_PATH="$RUN_ROOT/context.json"
uv run "$SCRIPT_DIR/prepare_briefing.py" --date "$TARGET_DATE" \
  --agenda "$AGENDA_PATH" --tasks "$TASKS_PATH" >"$CONTEXT_PATH"
BRIEFING_PATH="$STATE_ROOT/briefings/$TARGET_DATE.md"
DELIVERY_PATH="$STATE_ROOT/briefings/$TARGET_DATE.delivery.md"
PROMPT_FILE="$SKILL_DIR/references/prompts/briefing.md"
LOG_FILE="$STATE_ROOT/logs/$(date +%Y%m%dT%H%M%S%z)-command-center.log"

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

if [[ -f "$DELIVERY_PATH" ]]; then
  uv run "$SCRIPT_DIR/validate_briefing.py" "$BRIEFING_PATH" --delivery "$DELIVERY_PATH" | tee -a "$LOG_FILE"
else
  uv run "$SCRIPT_DIR/validate_briefing.py" "$BRIEFING_PATH" | tee -a "$LOG_FILE"
fi

case "${LIFEKERNEL_ASSISTANT_DELIVERY:-preview}" in
  preview)
    echo "briefing ready for preview: $BRIEFING_PATH"
    ;;
  feishu-self)
    MESSAGE_BODY="$(uv run "$SCRIPT_DIR/validate_briefing.py" "$BRIEFING_PATH" --delivery "$DELIVERY_PATH" --print-body)"
    lark-cli --profile "$PROFILE" im +messages-send --as bot --user-id "$OPEN_ID" \
      --markdown "$MESSAGE_BODY" --idempotency-key "lifekernel-briefing-${TARGET_DATE//-/}" \
      | tee "$RUN_ROOT/delivery.json"
    ;;
  *)
    echo "invalid LIFEKERNEL_ASSISTANT_DELIVERY; use preview or feishu-self" >&2
    exit 2
    ;;
esac
