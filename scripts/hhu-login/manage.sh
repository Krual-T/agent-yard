#!/bin/bash
# Install only after reviewing the candidate and approving the system change.
set -euo pipefail
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
SOURCE_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
FILES=(hhu-login.sh 99-hhu-login hhu-login.service hhu-login.timer hhu-session.py)
DESTINATIONS=(/etc/hhu-login/hhu-login.sh /etc/NetworkManager/dispatcher.d/99-hhu-login
    /etc/systemd/system/hhu-login.service /etc/hhu-login/systemd/hhu-login.timer
    /etc/hhu-login/hhu-session.py)
MODES=(0755 0755 0644 0644 0644)
PERMISSION_PATHS=(/etc/hhu-login /etc/hhu-login/systemd /etc/hhu-login/config.sh
    /etc/hhu-login/monitor_hhu.sh /etc/hhu-login/.hhu-login.lock)

[[ $EUID == 0 ]] || { printf 'Run with sudo or pkexec after approval.\n' >&2; exit 1; }

restore_files() {
    local backup=$1 i mode uid gid path
    systemctl stop hhu-login.timer
    systemctl stop hhu-login.service
    for i in "${!FILES[@]}"; do
        if [[ -f "$backup/original/${FILES[$i]}.absent" ]]; then
            rm -f -- "${DESTINATIONS[$i]}"
        else
            cp -a -- "$backup/original/${FILES[$i]}" "${DESTINATIONS[$i]}"
        fi
    done
    while read -r mode uid gid path; do
        chown "$uid:$gid" "$path"
        chmod "$mode" "$path"
    done < "$backup/permissions"
    systemctl daemon-reload
    if [[ -f "$backup/timer-enabled" ]]; then
        systemctl enable hhu-login.timer
    else
        systemctl disable hhu-login.timer
    fi
    if [[ -f "$backup/timer-active" ]]; then
        systemctl start hhu-login.timer
    fi
    printf 'Restored previous HHU files and timer state. Backup retained: %s\n' "$backup"
}

case "${1:-}" in
    install)
        # This installer targets the verified ThinkPad layout, including its timer symlink.
        [[ $(readlink -f /etc/systemd/system/hhu-login.timer) == /etc/hhu-login/systemd/hhu-login.timer ]]
        for path in "${DESTINATIONS[@]}" "${PERMISSION_PATHS[@]}"; do
            if [[ "$path" == /etc/hhu-login/hhu-session.py && ! -e "$path" && ! -L "$path" ]]; then continue; fi
            [[ -e "$path" && ! -L "$path" ]]
        done
        if systemctl is-active --quiet hhu-login.service || systemctl is-active --quiet hhu-monitor.service; then
            printf 'An HHU service is running. Wait for it to finish before installing.\n' >&2
            exit 1
        fi
        if systemctl is-enabled --quiet hhu-monitor.service; then
            printf 'Legacy monitor is enabled; review its use before installing.\n' >&2
            exit 1
        fi
        for script in hhu-login.sh 99-hhu-login manage.sh; do
            bash -n "$SOURCE_DIR/$script"
        done
        systemd-analyze verify "$SOURCE_DIR/hhu-login.service" "$SOURCE_DIR/hhu-login.timer"
        backup=$(mktemp -d /var/backups/hhu-login.XXXXXXXX)
        mkdir "$backup/original" "$backup/candidate"
        stat -c '%a %u %g %n' "${PERMISSION_PATHS[@]}" > "$backup/permissions"
        for i in "${!FILES[@]}"; do
            if [[ -e "${DESTINATIONS[$i]}" ]]; then
                cp -a -- "${DESTINATIONS[$i]}" "$backup/original/${FILES[$i]}"
            else
                touch "$backup/original/${FILES[$i]}.absent"
            fi
            install -m "${MODES[$i]}" "$SOURCE_DIR/${FILES[$i]}" "$backup/candidate/${FILES[$i]}"
        done
        install -m 0700 "$SOURCE_DIR/manage.sh" "$backup/manage.sh"
        if systemctl is-enabled --quiet hhu-login.timer; then touch "$backup/timer-enabled"; fi
        if systemctl is-active --quiet hhu-login.timer; then touch "$backup/timer-active"; fi
        printf 'Backup and restore entry: %s\n' "$backup"
        # A failed installation restores the original files before returning failure.
        trap 'trap - ERR; restore_files "$backup"; exit 1' ERR
        systemctl stop hhu-login.timer
        systemctl stop hhu-login.service
        chown root:root "${PERMISSION_PATHS[@]}"
        chmod 0700 /etc/hhu-login /etc/hhu-login/systemd
        chmod 0600 /etc/hhu-login/config.sh /etc/hhu-login/.hhu-login.lock
        chmod 0755 /etc/hhu-login/monitor_hhu.sh
        for i in "${!FILES[@]}"; do
            install -o root -g root -m "${MODES[$i]}" "$backup/candidate/${FILES[$i]}" "${DESTINATIONS[$i]}"
        done
        systemctl daemon-reload
        systemctl enable --now hhu-login.timer
        systemctl --no-block start hhu-login.service
        trap - ERR
        printf 'Installed. Inspect: journalctl -u hhu-login.service -n 20\n'
        printf 'Rollback: sudo bash %q restore %q\n' "$backup/manage.sh" "$backup"
        ;;
    restore)
        backup=${2:?Supply the backup directory printed during installation}
        [[ "$backup" =~ ^/var/backups/hhu-login\.[A-Za-z0-9]{8}$ && -d "$backup/original" ]]
        [[ $(readlink -f /etc/systemd/system/hhu-login.timer) == /etc/hhu-login/systemd/hhu-login.timer ]]
        for i in "${!FILES[@]}"; do
            if ! cmp -s -- "$backup/candidate/${FILES[$i]}" "${DESTINATIONS[$i]}"; then
                printf 'File changed since installation; review before restoring: %s\n' "${DESTINATIONS[$i]}" >&2
                exit 1
            fi
        done
        restore_files "$backup"
        ;;
    *) printf 'Usage: %s install | restore /var/backups/hhu-login.XXXXXXXX\n' "$0" >&2; exit 2 ;;
esac
