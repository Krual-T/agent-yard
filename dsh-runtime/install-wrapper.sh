#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
bin_dir="$root/bin"
target_dir="${DSH_USER_BIN:-$HOME/.local/bin}"
official_entry="${DSH_OFFICIAL_INSTALL:-$HOME/.local/lib/node_modules/@deepseek-ai/dsh}/lib/bin.js"

if [[ ! -f "$official_entry" ]]; then
  printf 'install-wrapper: install the official npm DSH first: %s\n' "$official_entry" >&2
  exit 1
fi
for command in dsh dsh-official pnpm; do
  if [[ ! -x "$bin_dir/$command" ]]; then
    printf 'install-wrapper: wrapper is not executable: %s\n' "$bin_dir/$command" >&2
    exit 1
  fi
done
mkdir -p "$target_dir"
ln -sfn "$bin_dir/dsh" "$target_dir/dsh"
ln -sfn "$bin_dir/dsh-official" "$target_dir/dsh-official"
printf 'installed dsh source wrapper: %s -> %s\n' "$target_dir/dsh" "$bin_dir/dsh"
printf 'installed official fallback: %s -> %s\n' "$target_dir/dsh-official" "$bin_dir/dsh-official"
