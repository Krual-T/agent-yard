import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

export const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
export const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export function prefix() {
  return git('rev-parse', '--show-prefix') ? 'agent-yard/v' : 'v';
}
export function tags() {
  const p = prefix();
  return git('tag', '--merged', 'HEAD', '--sort=-version:refname', '--list', p + '*')
    .split('\n').filter(tag => stable.test(tag.slice(p.length)));
}
export function versionAt(ref = ''): string {
  const read = (file: string) => JSON.parse(ref ? git('show', ref + ':./' + file) : readFileSync(file, 'utf8'));
  const pkg = read('package.json');
  const lock = read('package-lock.json');
  if (pkg.name !== 'agent-yard' || !stable.test(pkg.version) || pkg.version !== lock.version ||
      lock.packages?.['']?.version !== pkg.version) throw Error('Invalid Yard package or lockfile version');
  return pkg.version;
}
export function bump(message: string) {
  const subject = message.split('\n')[0];
  const match = /^(feat|fix|perf|refactor|docs|test|ci|chore|build|style|revert)(?:\([^)]+\))?(!)?: \S/.exec(subject);
  if (!match) throw Error('Expected type(scope): summary, got ' + subject);
  if (match[2] || /^BREAKING[ -]CHANGE: \S/m.test(message)) return 3;
  return match[1] === 'feat' ? 2 : ['fix', 'perf', 'revert'].includes(match[1]) ? 1 : 0;
}
export function plan() {
  if (git('rev-parse', '--is-shallow-repository') !== 'false') throw Error('Fetch full history and tags first');
  const last = tags()[0];
  const first = git('log', '--diff-filter=A', '--format=%H', '--', 'scripts/release.ts').split('\n').at(-1);
  const version = versionAt();
  const baseline = last ? 'refs/tags/' + last : first;
  if (baseline && (versionAt(baseline) !== version || (last && last !== prefix() + version)))
    throw Error('Version drift: only release may change package versions');
  const messages = baseline ? git('log', '--no-merges', '--format=%B%x00', baseline + '..HEAD', '--', '.')
    .split('\0').map(s => s.trim()).filter(Boolean) : [];
  const level = Math.max(0, ...messages.map(bump));
  const parts = version.split('.').map(Number);
  if (level) {
    parts[3 - level]++;
    parts.fill(0, 4 - level);
  }
  const next = parts.join('.');
  const dirty = git('status', '--porcelain', '--', '.') !== '';
  const development = !last || messages.length > 0 || dirty;
  const display = development ? next + '-dev.' + messages.length + '+' + git('rev-parse','--short','HEAD') +
    (dirty ? '.dirty' : '') : version;
  return { last, version, display, next, tag: prefix() + next, pending: !last || level > 0,
    changes: messages.map(s => s.split('\n')[0]), head: git('rev-parse', 'HEAD') };
}

async function main() {
  const { values } = parseArgs({ options: { 'dry-run': { type: 'boolean' }, apply: { type: 'boolean' },
    message: { type: 'string' }, 'message-file': { type: 'string' } } });
  if (values['message-file']) {
    if (git('diff','--cached','--name-only','--','.')) bump(readFileSync(values['message-file'],'utf8'));
    return;
  }
  if (values.message !== undefined) { bump(values.message); return; }
  const preview = plan();
  console.log(JSON.stringify(preview, null, 2));
  if (!values.apply || values['dry-run'] || !preview.pending) return;
  const { tag, next, head, changes } = preview;
  const clean = () => {
    if (git('status', '--porcelain', '--', '.') || git('diff', '--cached', '--name-only') ||
        git('rev-parse', 'HEAD') !== head || git('tag', '-l', tag)) throw Error('Dirty tree, changed HEAD or existing tag');
  };
  clean();
  for (const script of ['check', 'build']) execFileSync('npm', ['run', script], { stdio: 'inherit' });
  clean();
  const files = ['package.json', 'package-lock.json', 'CHANGELOG.md'];
  const old = existsSync(files[2]) ? readFileSync(files[2], 'utf8') : '';
  execFileSync('npm', ['version', next, '--allow-same-version', '--no-git-tag-version', '--ignore-scripts'], { stdio: 'inherit' });
  if (versionAt() !== next) throw Error('Version update failed');
  writeFileSync(files[2], ['## ' + tag, '', ...(changes.length ? changes : ['Initial release']).map(s => '- ' + s), '', old].join('\n'));
  git('add', '--', ...files);
  process.env.YARD_RELEASING = '1';
  git('commit', '--only', '-m', 'chore(release): ' + tag, '--', ...files);
  git('tag', '-a', tag, '-m', tag, 'HEAD');
  console.log('Created local tag ' + tag);
}
if (import.meta.main) await main();
