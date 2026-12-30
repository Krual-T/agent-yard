import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { git, plan } from './release.ts';

const output =
  process.env.YARD_DIST || join(process.env.XDG_DATA_HOME || join(homedir(), '.local/share'), 'agent-yard-dist');
const WIN32_SKY_REL = 'runtimes/computer-use/app-26.1117.3838.0/win32-x64';
const DEFAULT_DIST_RETENTION = 5;

function sha256File(filePath: string): string {
  return createHash('sha256').update(readFileSync(filePath)).digest('hex');
}

function pruneDistArchives(distDir: string, keepFile: string) {
  if (process.env.YARD_DIST_KEEP_ALL === '1') return;
  try {
    const entries = readdirSync(distDir)
      .filter(name => /^yard-\d+\.\d+\.\d+-.+\.tar\.gz$/.test(name))
      .map(name => ({ name, mtime: statSync(join(distDir, name)).mtimeMs }))
      .sort((a, b) => b.mtime - a.mtime);
    for (const item of entries.slice(DEFAULT_DIST_RETENTION)) {
      if (item.name === keepFile) continue;
      rmSync(join(distDir, item.name), { force: true });
    }
  } catch {
    /* Retention cleanup is best-effort. */
  }
}

function publish() {
  const tagged = process.argv.includes('--tagged');
  if (!tagged && git('branch', '--show-current') !== 'main') return;
  const before = plan();
  if (tagged && (before.pending || !before.last || git('rev-parse', 'refs/tags/' + before.last + '^{commit}') !== before.head))
    throw Error('Package only an exact release tag');
  if (before.pending) {
    execFileSync('npm', ['run', 'release'], { stdio: 'inherit', env: { ...process.env, YARD_RELEASING: '1' } });
  }
  const { last, version, changes, pending } = plan();
  if (!last || pending || changes.length) return;
  const commit = git('rev-parse', 'refs/tags/' + last + '^{commit}');
  const file = 'yard-' + version + '-' + process.platform + '-' + process.arch + '.tar.gz';
  const index = join(output, 'latest.json');
  if (existsSync(index)) {
    const previous = JSON.parse(readFileSync(index, 'utf8'));
    if (previous.version === version && previous.commit !== commit) throw Error('Tag moved');
    if (previous.commit === commit && existsSync(join(output, file))) return;
  }
  const stage = mkdtempSync(join(output, '.build-'));
  try {
    const dir = join(stage, 'yard');
    mkdirSync(dir);
    const run = (command: string, args: string[]) =>
      execFileSync(command, args, {
        cwd: dir,
        stdio: 'inherit',
        env: { ...process.env, YARD_RELEASE_BUILD: '1', GIT_CEILING_DIRECTORIES: stage },
      });
    const archive = join(stage, 'source.tar');
    execFileSync('git', ['archive', '-o', archive, commit, '--', '.']);
    run('tar', ['-xf', archive]);
    run('npm', ['ci', '--no-audit', '--no-fund', '--prefer-offline']);
    run('npm', ['run', 'build']);

    let runtimes: { win32Sky?: { file: string; sha256: string; relPath: string } } | undefined;
    const win32SkyDir = join(dir, WIN32_SKY_REL);
    if (existsSync(win32SkyDir)) {
      const tmpSky = join(stage, 'win32-sky.tar.gz');
      run('tar', ['-czf', tmpSky, '-C', dir, WIN32_SKY_REL]);
      const skySha = sha256File(tmpSky);
      const skyFile = `yard-runtime-win32-sky-${skySha.slice(0, 12)}.tar.gz`;
      const skyDest = join(output, skyFile);
      if (!existsSync(skyDest)) renameSync(tmpSky, skyDest);
      else rmSync(tmpSky, { force: true });
      runtimes = { win32Sky: { file: skyFile, sha256: skySha, relPath: WIN32_SKY_REL } };
    }

    // The runtime bundle is self-contained via .local/*.mjs; strip build/dev/frontend bloat.
    for (const excluded of ['node_modules', 'test', 'docs', 'packages/web-ui', WIN32_SKY_REL]) {
      rmSync(join(dir, excluded), { recursive: true, force: true });
    }

    const manifest = {
      version,
      tag: last,
      commit,
      node: process.version,
      platform: process.platform,
      arch: process.arch,
      protocol: 'yard-graceful-v1',
      ...(runtimes ? { runtimes } : {}),
    };
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
    const bundle = join(stage, file);
    run('tar', ['-czf', bundle, '-C', stage, 'yard']);
    const sha256 = sha256File(bundle);
    const notes = readFileSync(join(dir, 'CHANGELOG.md'), 'utf8').split('\n## ')[0];
    writeFileSync(join(stage, 'latest.json'), JSON.stringify({ ...manifest, file, sha256, notes }, null, 2));
    renameSync(bundle, join(output, file));
    renameSync(join(stage, 'latest.json'), index);
    pruneDistArchives(output, file);
    console.log('Published', index);
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
if (!process.env.YARD_RELEASING) {
  mkdirSync(output, { recursive: true });
  if (process.argv.includes('--locked')) publish();
  else
    execFileSync('flock', [join(output, '.lock'), process.execPath, process.argv[1], '--locked', ...process.argv.slice(2)], {
      stdio: 'inherit',
    });
}
