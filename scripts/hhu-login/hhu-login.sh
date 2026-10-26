#!/bin/bash
# Keep the existing HHU eportal protocol; credentials stay in /etc.
set -uo pipefail
export LC_ALL=C

case "${1:-}" in
    ''|--check) ;;
    *) printf 'Usage: %s [--check]\n' "$0" >&2; exit 2 ;;
esac
CHECK_ONLY=${1:-}
source "${HHU_CONFIG_FILE:-/etc/hhu-login/config.sh}"
: "${TARGET_SSID:?Missing TARGET_SSID}"
: "${PORTAL_USERNAME:?Missing PORTAL_USERNAME}"
: "${PORTAL_PASSWORD:?Missing PORTAL_PASSWORD}"
: "${SERVICE_NAME:?Missing SERVICE_NAME}"
WIFI_INTERFACE=${WIFI_INTERFACE:-wlp0s20f3}
RUNTIME_DIR=${RUNTIME_DIRECTORY:-/run/hhu-login}
STATE_DIR=${STATE_DIRECTORY:-/var/lib/hhu-login}
SESSION_HELPER=$(dirname -- "${BASH_SOURCE[0]}")/hhu-session.py
CHECK_URL=http://10.96.0.155
LOGIN_URL='http://eportal.hhu.edu.cn/eportal/InterFace.do?method=login'
USER_AGENT='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
CURL_ARGS=(-q -4 --noproxy '*' --interface "$WIFI_INTERFACE"
    --connect-timeout 2 --max-time 5 --silent --show-error --fail
    --user-agent "$USER_AGENT")

log() { printf '[HHU_LOGIN] %s\n' "$*"; }

get_current_ssid() {
    timeout 3s nmcli --escape no -t -f IN-USE,SSID device wifi list \
        --rescan no ifname "$WIFI_INTERFACE" 2>/dev/null |
        awk '/^\*:/ { print substr($0, 3); exit }'
}

probe() {
    local result
    result=$(curl "${CURL_ARGS[@]}" --location --max-redirs 4 \
        --write-out '\n%{url_effective}' "$CHECK_URL") || return 1
    LANDING_URL=${result##*$'\n'}
    LANDING_HTML=${result%$'\n'*}
    [[ -n "$LANDING_HTML" ]]
}

authenticated() {
    case "$LANDING_URL" in
        http://10.96.0.155/eportal/success.jsp*|http://eportal.hhu.edu.cn/eportal/success.jsp*) return 0 ;;
        *) return 1 ;;
    esac
}

double_encode() {
    # stdin keeps credentials out of subprocess argument lists.
    printf '%s' "$1" | python3 -c \
        'import sys, urllib.parse as u; print(u.quote(u.quote(sys.stdin.read(), safe=""), safe=""))'
}

remember_session() {
    printf '%s\n%s' "$PORTAL_USERNAME" "$LANDING_URL" |
        python3 "$SESSION_HELPER" remember "$WIFI_INTERFACE" "$STATE_DIR" "$TARGET_SSID" ||
        log 'Could not remember the current session for later recovery.'
}

attempt() {
    local current_ssid final_login_url query_string payload response result retry_after
    current_ssid=$(get_current_ssid) || { log 'Cannot read Wi-Fi state.'; return 1; }
    if [[ "$current_ssid" != "$TARGET_SSID" ]]; then
        [[ "$CHECK_ONLY" != --check ]] || log 'Not connected to the target SSID.'
        return 0
    fi
    probe || { log 'Portal probe failed; the network may still be settling.'; return 1; }
    if authenticated; then
        [[ "$CHECK_ONLY" != --check ]] || log 'Portal session is authenticated (read-only check).'
        [[ "$CHECK_ONLY" == --check ]] || remember_session
        if [[ "$CHECK_ONLY" != --check && -f "$RUNTIME_DIR/retry-after" ]]; then
            printf '0\n' > "$RUNTIME_DIR/retry-after"
        fi
        return 0
    fi
    case "$LANDING_URL" in
        http://123.123.123.123/*) ;;
        *) log 'Unexpected portal page; no credentials sent.'; return 1 ;;
    esac
    final_login_url=$(printf '%s' "$LANDING_HTML" |
        grep -oE "top\.self\.location\.href='(http[^']*index\.jsp\?[^']*)'" |
        sed -E "s/^top\.self\.location\.href='//; s/'$//")
    [[ -n "$final_login_url" ]] || { log 'Portal parameters are not ready.'; return 1; }
    if [[ "$CHECK_ONLY" == --check ]]; then
        log 'Portal authentication is required (read-only check).'
        return 10
    fi
    if [[ -f "$RUNTIME_DIR/retry-after" ]]; then
        read -r retry_after < "$RUNTIME_DIR/retry-after"
        if [[ "$retry_after" =~ ^[0-9]+$ ]] && (( $(date +%s) < retry_after )); then
            return 0
        fi
    fi
    # A queued event may outlive its connection. Recheck before sending credentials.
    current_ssid=$(get_current_ssid) || return 1
    [[ "$current_ssid" == "$TARGET_SSID" ]] || return 0
    query_string=${final_login_url#*\?}
    payload="userId=$(double_encode "$PORTAL_USERNAME")&password=$(double_encode "$PORTAL_PASSWORD")&service=$(double_encode "$SERVICE_NAME")&queryString=$(double_encode "$query_string")&operatorPwd=&operatorUserId=&validcode=&passwordEncrypt=false"
    log 'Portal authentication required; sending login request.'
    response=$(printf '%s' "$payload" | curl "${CURL_ARGS[@]}" \
        --header 'Content-Type: application/x-www-form-urlencoded; charset=UTF-8' \
        --data-binary @- "$LOGIN_URL") || return 1
    result=$(printf '%s' "$response" | python3 -c \
        'import json, sys; print(json.load(sys.stdin).get("result", ""))' 2>/dev/null) || return 1
    if [[ "$result" == success ]]; then
        probe && authenticated || { log 'Login accepted; waiting for portal session confirmation.'; return 1; }
        remember_session
        log 'Login successful; portal session confirmed.'
        return 0
    fi
    if [[ "$result" == fail ]]; then
        current_ssid=$(get_current_ssid) || return 1
        [[ "$current_ssid" == "$TARGET_SSID" ]] || return 0
        if printf '%s\n%s' "$PORTAL_USERNAME" "$response" |
            python3 "$SESSION_HELPER" recover "$WIFI_INTERFACE" "$STATE_DIR" "$TARGET_SSID"; then
            return 1
        fi
        printf '%s\n' "$(( $(date +%s) + 300 ))" > "$RUNTIME_DIR/retry-after"
        log 'Portal rejected login; pausing further submissions for 5 minutes. Check account/service settings.'
        return 2
    fi
    log 'Unrecognized login response.'
    return 1
}

if [[ "$CHECK_ONLY" == --check ]]; then
    attempt
    exit $?
fi

# systemd coalesces service starts; flock also protects direct invocations.
exec 9>"$RUNTIME_DIR/login.lock" || exit 1
flock -n 9 || exit 0
for delay in 0 2 5; do
    (( delay == 0 )) || sleep "$delay"
    attempt
    status=$?
    case "$status" in
        0) exit 0 ;;
        2) exit 1 ;;
    esac
done
log 'Recovery attempts exhausted; the next timer/event will check again.'
exit 1
