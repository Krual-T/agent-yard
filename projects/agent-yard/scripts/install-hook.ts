import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { git } from './release.ts';

const hook = resolve(git('rev-parse','--git-path','hooks/commit-msg'));
const prefix = git('rev-parse','--show-prefix');
const script = `#!/bin/sh
# Agent Yard commit check
set -eu
case "$1" in /*) msg=$1 ;; *) msg=$PWD/$1 ;; esac
test ! -f "$(git rev-parse --git-path MERGE_HEAD)" || exit 0
cd "$(git rev-parse --show-toplevel)"
test -f '${prefix.replaceAll("'", "'\\''")}scripts/release.ts' || exit 0
cd '${prefix.replaceAll("'", "'\\''") || "."}'
git diff --cached --quiet -- . && exit 0
node scripts/release.ts --message-file "$msg"
`;
if (existsSync(hook)) {
  if (readFileSync(hook,'utf8') !== script) throw Error('Existing hook retained: ' + hook);
} else {
  mkdirSync(dirname(hook),{recursive:true});
  writeFileSync(hook,script,{flag:'wx',mode:0o755});
}
console.log(hook);
