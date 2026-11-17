#!/system/bin/sh
MODDIR=${0%/*}
DATA=/data/adb/hhu-login
BB=/data/adb/ksu/bin/busybox
umask 077
[ -d "$DATA" ] || exit 1
exec 9>"$DATA/service.lock"
"$BB" flock -n 9 || exit 0
printf '%s\n' "$$" >"$DATA/supervisor.pid"
child=
trap 'test -z "$child" || kill -TERM "$child" 2>/dev/null; rm -f "$DATA/supervisor.pid"; exit 0' TERM INT
while [ ! -e "$MODDIR/disable" ] && [ ! -e "$MODDIR/remove" ]; do
    # At boot, Binder services can still be coming up. The first round retries
    # normally; no network, Termux, computer, or unlocked app data is required.
    "$DATA/hhu-login" --daemon </dev/null >/dev/null 2>&1 &
    child=$!
    wait "$child"
    child=
    [ -e "$MODDIR/disable" ] || [ -e "$MODDIR/remove" ] || "$BB" sleep 5
done
rm -f "$DATA/supervisor.pid"
