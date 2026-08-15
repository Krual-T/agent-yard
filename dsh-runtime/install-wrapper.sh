#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
bin_dir="$root/bin"
target_dir="${DSH_USER_BIN:-$HOME/.local/bin}"

for command in dsh pnpm; do
  if [[ ! -x "$bin_dir/$command" ]]; then
    printf 'install-wrapper: wrapper is not executable: %s\n' "$bin_dir/$command" >&2
    exit 1
  fi
done
mkdir -p "$target_dir"
ln -sfn "$bin_dir/dsh" "$target_dir/dsh"
printf 'installed dsh source wrapper: %s -> %s\n' "$target_dir/dsh" "$bin_dir/dsh"
