import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

export const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trimEnd();
export const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export function prefix() {
  return git('rev-parse', '--show-prefix') ? 'agent-yard/v' : 'v';
}
export function tags(ref = 'HEAD'): string[] {
  const p = prefix();
  return git('tag', '--merged', ref, '--sort=-version:refname', '--list', p + '*')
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
export function plan(ref = 'HEAD') {
  if (git('rev-parse', '--is-shallow-repository') !== 'false') throw Error('Fetch full history and tags first');
  const head = git('rev-parse', ref + '^{commit}');
  const last = tags(head)[0];
  const first = git('log', '--diff-filter=A', '--format=%H', head, '--', 'scripts/release.ts').split('\n').at(-1);
  const version = ref === 'HEAD' ? versionAt() : versionAt(head);
  const baseline = last ? 'refs/tags/' + last : first;
  if (baseline && (versionAt(baseline) !== version || (last && last !== prefix() + version)))
    throw Error('Version drift: only release may change package versions');
  const messages = baseline ? git('log', '--no-merges', '--format=%B%x00', baseline + '..' + head, '--', '.')
    .split('\0').map(s => s.trim()).filter(Boolean) : [];
  const level = Math.max(0, ...messages.map(bump));
  const parts = version.split('.').map(Number);
  if (level) {
    parts[3 - level]++;
    parts.fill(0, 4 - level);
  }
  const next = parts.join('.');
  const dirty = ref === 'HEAD' && git('status', '--porcelain', '--', '.') !== '';
  const development = !last || messages.length > 0 || dirty;
  const display = development ? next + '-dev.' + messages.length + '+' + git('rev-parse','--short', head) +
    (dirty ? '.dirty' : '') : version;
  return { last, version, display, next, tag: prefix() + next, pending: !last || level > 0,
    changes: messages.map(s => s.split('\n')[0]), head };
}

export function assertNoGitOperationInProgress(): void {
  for (const marker of ['MERGE_HEAD', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'REBASE_HEAD', 'rebase-merge', 'rebase-apply', 'BISECT_LOG']) {
    if (existsSync(git('rev-parse', '--git-path', marker))) throw Error('Git operation in progress: ' + marker);
  }
}

export function checkPrePush(stdinText: string, env: NodeJS.ProcessEnv = process.env): void {
  if (env.YARD_RELEASING === '1' || env.YARD_ALLOW_UNRELEASED_PUSH === '1') return;
  for (const line of stdinText.split('\n')) {
    const [, oid, target] = line.trim().split(/\s+/);
    if (target !== 'refs/heads/main' || /^0+$/.test(oid)) continue;
    const preview = plan(oid);
    if (preview.pending) throw Error(`Pending release ${preview.tag} on main (${preview.changes.length} change(s)). Run "npm run release -- --push" or set YARD_ALLOW_UNRELEASED_PUSH=1.`);
  }
}

function releaseGit(...args: string[]) {
  execFileSync('git', args, { stdio: 'inherit', env: { ...process.env, YARD_RELEASING: '1' } });
}

function createRelease(preview: ReturnType<typeof plan>) {
  const { tag, next, head, changes } = preview;
  const clean = () => {
    if (git('status', '--porcelain', '--', '.') || git('diff', '--cached', '--name-only') ||
        git('rev-parse', 'HEAD') !== head || git('tag', '-l', tag)) throw Error('Dirty tree, changed HEAD or existing tag');
  };
  clean();
  execFileSync('npm', ['run', 'check'], { stdio: 'inherit' });
  clean();
  const files = ['package.json', 'package-lock.json', 'CHANGELOG.md'];
  const snapshots = files.map(file => existsSync(file) ? readFileSync(file) : null);
  const old = snapshots[2]?.toString('utf8') ?? '';
  let tagging = false;
  try {
    execFileSync('npm', ['version', next, '--allow-same-version', '--no-git-tag-version', '--ignore-scripts'], { stdio: 'inherit' });
    if (versionAt() !== next) throw Error('Version update failed');
    writeFileSync(files[2], ['## ' + tag, '', ...(changes.length ? changes : ['Initial release']).map(s => '- ' + s), '', old].join('\n'));
    git('add', '--', ...files);
    releaseGit('commit', '--only', '-m', 'chore(release): ' + tag, '--', ...files);
    tagging = true;
    git('tag', '-a', tag, '-m', tag, 'HEAD');
  } catch (error) {
    const current = git('rev-parse', 'HEAD');
    if (tagging && git('tag', '-l', tag) && git('rev-parse', 'refs/tags/' + tag + '^{}') === current) {
      git('tag', '-d', tag);
    }
    if (current !== head) git('reset', '--hard', head);
    files.forEach((file, i) => {
      const original = snapshots[i];
      if (original === null) rmSync(file, { force: true });
      else writeFileSync(file, original);
    });
    git('reset', '-q', 'HEAD', '--', ...files);
    throw error;
  }
  console.log('Created local tag ' + tag);
}

function main() {
  const { values } = parseArgs({ allowPositionals: true, options: {
    'dry-run': { type: 'boolean' }, apply: { type: 'boolean' }, 'pre-push': { type: 'boolean' },
    push: { type: 'boolean' }, dist: { type: 'boolean' }, remote: { type: 'string' },
    message: { type: 'string' }, 'message-file': { type: 'string' },
  } });
  if (values['message-file']) {
    if (git('diff','--cached','--name-only','--','.')) bump(readFileSync(values['message-file'],'utf8'));
    return;
  }
  if (values.message !== undefined) { bump(values.message); return; }
  if (values['pre-push']) return checkPrePush(readFileSync(0, 'utf8'));
  const apply = !values['dry-run'] && (values.apply || values.push || values.dist);
  if (apply) {
    assertNoGitOperationInProgress();
    if (values.push && git('branch', '--show-current') !== 'main') throw Error('Release --push must run on main');
  }
  const preview = plan();
  console.log(JSON.stringify(preview, null, 2));
  if (!apply) return;
  if (preview.pending) createRelease(preview);
  if (values.dist) {
    const env = { ...process.env };
    delete env.YARD_RELEASING;
    execFileSync(process.execPath, ['scripts/publish.ts', '--tagged'], { stdio: 'inherit', env });
  }
  if (values.push) {
    const pushedTag = preview.pending ? preview.tag : preview.last;
    if (!pushedTag) throw Error('No release tag to push');
    releaseGit('push', '--atomic', values.remote || 'origin', 'HEAD:refs/heads/main', 'refs/tags/' + pushedTag);
  }
}
if (import.meta.main) main();
