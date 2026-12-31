import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { git } from './release.ts';

if (git('config', '--local', '--list').includes('core.hookspath=')) throw Error('Use the existing hooks manager');
const hooks = resolve(git('rev-parse', '--git-path', 'hooks'));
const prefix = git('rev-parse', '--show-prefix').replaceAll("'", "'\\''");
const enterYard = `cd "$(git rev-parse --show-toplevel)"
test -f '${prefix}scripts/release.ts' || exit 0
cd '${prefix || '.'}'`;
const checks = [
  { name: 'commit-msg', header: '#!/bin/sh\n# Agent Yard commit check\n', body: `set -eu
case "$1" in /*) msg=$1 ;; *) msg=$PWD/$1 ;; esac
test ! -f "$(git rev-parse --git-path MERGE_HEAD)" || exit 0
${enterYard}
git diff --cached --quiet -- . && exit 0
node scripts/release.ts --message-file "$msg"
` },
  { name: 'pre-push', header: '#!/bin/sh\n# Agent Yard pre-push check\n', body: `set -eu
[ -z "\${YARD_RELEASING:-}\${YARD_ALLOW_UNRELEASED_PUSH:-}" ] || exit 0
${enterYard}
unset GIT_INDEX_FILE GIT_PREFIX
exec node scripts/release.ts --pre-push "$@"
` },
];

for (const { name, header } of checks) {
  const hook = resolve(hooks, name);
  if (existsSync(hook) && !readFileSync(hook, 'utf8').startsWith(header)) throw Error('Existing hook retained: ' + hook);
}
mkdirSync(hooks, { recursive: true });
for (const { name, header, body } of checks) {
  const hook = resolve(hooks, name);
  writeFileSync(hook, header + body);
  chmodSync(hook, 0o755);
  console.log(hook);
}
for (const name of ['post-merge', 'post-commit']) {
  const hook = resolve(hooks, name);
  if (existsSync(hook) && readFileSync(hook, 'utf8').startsWith('#!/bin/sh\n# Agent Yard release\n')) rmSync(hook);
}
