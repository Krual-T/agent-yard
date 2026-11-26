#!/usr/bin/env python3
"""Mount registered remote directories; run project commands through SSH."""

import argparse
import csv
from pathlib import Path, PurePosixPath
import re
import shlex
import subprocess
import sys


ROOT = Path(__file__).resolve().parents[2]
SSH_OPTIONS = [
    "BatchMode=yes", "StrictHostKeyChecking=yes", "ConnectTimeout=10",
    "ServerAliveInterval=15", "ServerAliveCountMax=3",
]
MOUNT_OPTIONS = SSH_OPTIONS + [
    "reconnect", "idmap=user", "dir_cache=no", "direct_io",
    "no_readahead", "sshfs_sync", "attr_timeout=0", "entry_timeout=0",
    "negative_timeout=0",
]


def mounted_filesystems():
    """Read mount metadata without accessing a possibly disconnected mount."""
    def unescape(value):
        return re.sub(r"\\([0-7]{3})", lambda m: chr(int(m[1], 8)), value)

    mounts = {}
    for line in Path("/proc/self/mountinfo").read_text().splitlines():
        before, after = line.split(" - ", 1)
        kind, source, *_ = after.split()
        mounts[unescape(before.split()[4])] = (kind, unescape(source))
    return mounts


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workspace", type=Path, default=ROOT)
    commands = parser.add_subparsers(dest="action", required=True)
    commands.add_parser("list", help="show configured paths and mount state")
    for action in ("mount", "unmount"):
        command = commands.add_parser(action)
        command.add_argument("names", nargs="*", help="default: all entries")
    execute = commands.add_parser("exec", help="execute argv on the registered SSH host")
    execute.add_argument("name")
    execute.add_argument("command", nargs=argparse.REMAINDER)
    args = parser.parse_args()

    with Path(__file__).resolve().with_suffix(".tsv").open(newline="") as stream:
        entries = list(csv.DictReader(stream, delimiter="\t"))
    if not entries or len({entry["name"] for entry in entries}) != len(entries):
        parser.error("mount table must contain unique names")
    workspace = args.workspace.absolute()
    for entry in entries:
        relative = Path(entry["local"])
        if relative.is_absolute() or ".." in relative.parts:
            parser.error("local paths must stay inside the workspace")
        if not PurePosixPath(entry["remote"]).is_absolute():
            parser.error("remote paths must be absolute")
        entry["target"] = workspace / relative
        entry["source"] = f"{entry['host']}:{entry['remote']}"

    requested = [args.name] if args.action == "exec" else getattr(args, "names", [])
    unknown = set(requested) - {entry["name"] for entry in entries}
    if unknown:
        parser.error(f"unknown entries: {', '.join(sorted(unknown))}")
    selected = [entry for entry in entries if not requested or entry["name"] in requested]

    if args.action == "exec":
        command = args.command
        if command[:1] == ["--"]:
            command = command[1:]
        if not command:
            parser.error("exec requires a command after the entry name")
        entry = selected[0]
        remote_command = f"cd {shlex.quote(entry['remote'])} && {shlex.join(command)}"
        ssh = ["ssh"]
        for option in SSH_OPTIONS:
            ssh.extend(["-o", option])
        return subprocess.run([*ssh, entry["host"], remote_command]).returncode

    for entry in selected:
        target = entry["target"]
        mounted = mounted_filesystems().get(str(target))
        expected = ("fuse.sshfs", entry["source"])
        if args.action == "list":
            state = "mounted" if mounted == expected else "other mount" if mounted else "unmounted"
            print(f"{entry['name']}\t{state}\t{entry['source']}\t{target}")
        elif mounted and mounted != expected:
            raise RuntimeError(f"different filesystem already mounted at {target}: {mounted}")
        elif args.action == "mount":
            if not mounted:
                if target.is_symlink():
                    raise RuntimeError(f"mountpoint must be a directory, not a symlink: {target}")
                target.mkdir(parents=True, exist_ok=True)
                if any(target.iterdir()):
                    raise RuntimeError(f"refusing to hide nonempty directory: {target}")
                subprocess.run([
                    "sshfs", entry["source"], str(target), "-o", ",".join(MOUNT_OPTIONS),
                ], check=True, timeout=30)
                if mounted_filesystems().get(str(target)) != expected:
                    raise RuntimeError(f"mount did not become available: {target}")
            print(f"mounted {entry['name']}: {target}")
        elif args.action == "unmount":
            if mounted:
                subprocess.run(["fusermount3", "-u", str(target)], check=True, timeout=15)
            print(f"unmounted {entry['name']}: {target}")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, RuntimeError, subprocess.SubprocessError) as error:
        print(f"mounts: {error}", file=sys.stderr)
        sys.exit(1)
