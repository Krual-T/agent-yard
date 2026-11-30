#!/usr/bin/env bash
set -euo pipefail

PERIOD="${1:-}"
TARGET="${2:-}"
ARGS=()
case "$PERIOD" in
  day) [[ -z "$TARGET" ]] || ARGS=(--date "$TARGET") ;;
  week) [[ -z "$TARGET" ]] || ARGS=(--week "$TARGET") ;;
  month|year) exit 0 ;; # Obsolete installed timers must not start another review.
  *) echo "usage: $0 day [YYYY-MM-DD] | week [YYYY-Www]" >&2; exit 2 ;;
esac

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$(git -C "$SCRIPT_DIR" rev-parse --show-toplevel)"
export PATH="$HOME/.local/bin:$HOME/.npm-global/bin:$PATH"
export PYTHONDONTWRITEBYTECODE=1
umask 077
exec uv run --locked python "$SCRIPT_DIR/review_cycle.py" "report-$PERIOD" "${ARGS[@]}"
