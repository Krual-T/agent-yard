#!/usr/bin/env bash
set -euo pipefail

# The desktop UI and Yard use the same user-owned Codex daemon.
unset CODEX_CLI_PATH CODEX_APP_SERVER_FORCE_CLI
"$HOME/.local/bin/codex" -c features.code_mode_host=true app-server daemon start >/dev/null
export CODEX_APP_SERVER_WS_URL="ws+unix://localhost${CODEX_HOME:-$HOME/.codex}/app-server-control/app-server-control.sock:/rpc"

exec /usr/bin/chatgpt --password-store=kwallet5 "$@"
