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

if (process.argv.includes('--automatic')) {
  if (git('config','--local','--list').includes('core.hookspath=')) throw Error('Use the existing hooks manager');
  const body = `#!/bin/sh
# Agent Yard release
set -eu
[ -z "\${YARD_RELEASING:-}" ] || exit 0
[ "$(git branch --show-current)" = main ] || exit 0
cd '${prefix.replaceAll("'", "'\\''") || "."}'
test -f scripts/publish.ts || exit 0
unset GIT_INDEX_FILE GIT_PREFIX GIT_DIR GIT_WORK_TREE
if [ "$(basename "$0")" = post-merge ]; then base=ORIG_HEAD; else base=HEAD^; fi
git diff --quiet "$base" HEAD -- . && exit 0
node scripts/publish.ts || { echo 'Yard release failed. Retry with npm run release:auto.' >&2; exit 1; }
`;
  for (const name of ['post-merge','post-commit']) {
    const file = resolve(dirname(hook),name);
    if (existsSync(file)) {
      if (readFileSync(file,'utf8') !== body) throw Error('Existing hook retained: '+file);
    } else writeFileSync(file,body,{flag:'wx',mode:0o755});
  }
}
