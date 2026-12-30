import {
  source,
  manifest,
  downloadToFile,
  findRelease,
  verifyReleasePreflight,
  windowsHost,
  type ReleaseManifest,
  type UpdatePhase,
} from '../packages/host-server/src/infrastructure/updates.ts';
import { readyForService } from './wsl-service.ts';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import {
  createReadStream,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  cpSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { stable } from './release.ts';

const home = process.env.XDG_DATA_HOME || join(homedir(), '.local/share');
const root = join(home, 'agent-yard');
const here = dirname(fileURLToPath(import.meta.url));
const config = join(root, 'config');
const feed = source();
const read = (p: string) => (existsSync(p) ? readFileSync(p, 'utf8').trim() : '');

export function compare(a: string, b: string) {
  if (!stable.test(a) || !stable.test(b)) throw Error('Invalid version');
  const right = b.split('.').map(Number);
  return a.split('.').map((part, i) => Number(part) - right[i]).find(Boolean) || 0;
}

function writeProgress(data: {
  phase: UpdatePhase;
  version?: string;
  commit?: string;
  kind?: 'update' | 'rollback';
  received?: number;
  total?: number;
  error?: string;
}) {
  const file = process.env.YARD_UPDATE_PROGRESS_FILE;
  if (!file) return;
  try {
    writeFileSync(file, JSON.stringify({ ...data, updatedAt: Date.now() }));
  } catch {
    /* Progress reporting is best-effort. */
  }
}

async function sha256Stream(filePath: string): Promise<string> {
  const hash = createHash('sha256');
  await pipeline(createReadStream(filePath), hash);
  return hash.digest('hex');
}

function parseOption(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag);
  if (idx === -1) return undefined;
  return args[idx + 1];
}

function stripOptions(args: string[], flagsWithValues: string[]): string[] {
  const result: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (flagsWithValues.includes(args[i]!)) {
      i += 1;
      continue;
    }
    result.push(args[i]!);
  }
  return result;
}

function setup() {
  const bin = join(homedir(), '.local/bin/yard');
  const destination = join(root, 'cli');
  if (existsSync(bin) && !read(bin).startsWith('#!/bin/sh\n# Agent Yard CLI\n')) throw Error('Existing yard command retained');
  mkdirSync(dirname(bin), { recursive: true });
  mkdirSync(destination, { recursive: true });
  const updates = '../packages/host-server/src/infrastructure/updates.ts';
  cpSync(join(here, updates), join(destination, updates));
  for (const file of ['yard.ts', 'release.ts', 'service.ts', 'wsl-service.ts'])
    cpSync(join(here, file), join(destination, file));
  writeFileSync(join(root, 'package.json'), '{"type":"module","private":true}');
  const entry = join(destination, 'yard.ts').replaceAll("'", "'\\''");
  writeFileSync(bin, "#!/bin/sh\n# Agent Yard CLI\nexec node --use-env-proxy '" + entry + "' \"$@\"\n", { mode: 0o755 });
  if (process.env.YARD_FEED) writeFileSync(join(root, 'feed'), feed.startsWith('https://') ? feed : resolve(feed));
  console.log('Installed', bin);
}

async function ensureWin32Sky(targetDir: string, latest: ReleaseManifest) {
  if (!windowsHost) return;
  const spec = latest.runtimes?.win32Sky;
  if (!spec || !/^[0-9a-f]{64}$/.test(spec.sha256)) return;
  const sharedRoot = join(root, 'shared-runtimes', spec.sha256);
  const sharedTarget = join(sharedRoot, spec.relPath);
  if (!existsSync(sharedTarget)) {
    const stage = mkdtempSync(join(root, '.runtime-'));
    try {
      const archive = join(stage, 'runtime.tgz');
      await downloadToFile(feed, spec.file, archive, latest.version);
      if ((await sha256Stream(archive)) !== spec.sha256) throw Error('Win32 Sky runtime checksum mismatch');
      mkdirSync(join(stage, 'extracted'), { recursive: true });
      execFileSync('tar', ['-xzf', archive, '-C', join(stage, 'extracted')]);
      mkdirSync(dirname(sharedRoot), { recursive: true });
      renameSync(join(stage, 'extracted'), sharedRoot);
    } finally {
      rmSync(stage, { recursive: true, force: true });
    }
  }
  const linkPath = join(targetDir, spec.relPath);
  if (!existsSync(linkPath) && existsSync(sharedTarget)) {
    mkdirSync(dirname(linkPath), { recursive: true });
    symlinkSync(sharedTarget, linkPath);
  }
}

async function ensureRelease(latest: ReleaseManifest, kind: 'update' | 'rollback' = 'update') {
  // A local `npm run service -- prepare` build lives in the same releases directory.
  const existing = findRelease({ version: latest.version, commit: latest.commit });
  if (existing) {
    writeProgress({ phase: 'ready', version: latest.version, commit: latest.commit, kind });
    return existing;
  }
  const parent = join(root, 'releases');
  mkdirSync(parent, { recursive: true });
  if (!/^v\d+\.\d+\.\d+$/.test(latest.node)) throw Error('Invalid Node version');
  const target = join(parent, 'v' + latest.version + '-' + latest.node);
  if (!existsSync(target)) {
    const stage = mkdtempSync(join(root, '.download-'));
    try {
      const archive = join(stage, 'package.tgz');
      writeProgress({ phase: 'downloading', version: latest.version, commit: latest.commit, kind, received: 0 });
      const progress = (received: number, total?: number) => {
        writeProgress({ phase: 'downloading', version: latest.version, commit: latest.commit, kind, received, total });
      };
      await downloadToFile(feed, latest.file, archive, latest.version, undefined, progress);
      writeProgress({ phase: 'verifying', version: latest.version, commit: latest.commit, kind });
      if ((await sha256Stream(archive)) !== latest.sha256) throw Error('Checksum mismatch');
      writeProgress({ phase: 'extracting', version: latest.version, commit: latest.commit, kind });
      execFileSync('tar', ['-xzf', 'package.tgz'], { cwd: stage });
      const extractedDir = join(stage, 'yard');
      const bundled = JSON.parse(read(join(extractedDir, 'manifest.json')));
      if (bundled.commit !== latest.commit || bundled.version !== latest.version) throw Error('Manifest mismatch');
      if (existsSync(join(extractedDir, '.local', 'host-server.mjs'))) {
        writeProgress({ phase: 'preflight', version: latest.version, commit: latest.commit, kind });
        await verifyReleasePreflight(extractedDir);
      }
      await ensureWin32Sky(extractedDir, latest).catch(err => {
        console.warn('Optional Win32 Sky runtime skipped:', err instanceof Error ? err.message : String(err));
      });
      renameSync(extractedDir, target);
    } finally {
      rmSync(stage, { recursive: true, force: true });
    }
  }
  if (JSON.parse(read(join(target, 'manifest.json'))).commit !== latest.commit) throw Error('Changed release');
  writeProgress({ phase: 'ready', version: latest.version, commit: latest.commit, kind });
  return target;
}

async function main() {
  const [command = 'status', ...args] = process.argv.slice(2);
  if (command === 'setup') return setup();
  if (!readyForService(command, 'yard install')) return;
  const dry = args.includes('--dry-run');
  const localDirArg = parseOption(args, '--local-dir');
  const requestedVersion = parseOption(args, '--version')?.replace(/^v/, '');
  const serviceArgs = stripOptions(args, ['--local-dir', '--version']);
  const cwd = read(join(root, 'config-source')) || config;
  if (
    ![
      'status',
      'check',
      'doctor',
      'versions',
      'logs',
      'install',
      'start',
      'stop',
      'restart',
      'update',
      'download',
      'apply',
      'uninstall',
      'rollback',
      'prune',
      'acp-status',
      'acp-restart',
    ].includes(command)
  ) {
    throw Error(
      'Expected yard status, check, install, download, apply, update, rollback, start, stop, restart, logs, acp-status, acp-restart, doctor or uninstall',
    );
  }
  const current = join(root, 'current');
  const version = JSON.parse(read(join(current, '.local/version.json')) || '{}').version;
  const env: NodeJS.ProcessEnv = { ...process.env, YARD_CLIENT: '1' };

  // Pure local apply path: zero outbound network calls!
  if (command === 'apply' && localDirArg) {
    const resolvedDir = resolve(localDirArg);
    if (!existsSync(join(resolvedDir, 'manifest.json')) || !existsSync(join(resolvedDir, '.local/source-workspace.js'))) {
      throw Error('Invalid local release directory: ' + resolvedDir);
    }
    if (existsSync(join(resolvedDir, '.local/host-server.mjs'))) {
      await verifyReleasePreflight(resolvedDir);
    }
    env.YARD_BUNDLE = resolvedDir;
    if (!dry) mkdirSync(cwd, { recursive: true });
    execFileSync(process.execPath, [join(here, 'service.ts'), 'update', ...serviceArgs], {
      cwd: existsSync(cwd) ? cwd : here,
      env,
      stdio: 'inherit',
    });
    return;
  }

  // Targeted version rollback via CLI (`yard rollback --version X.Y.Z`)
  if (command === 'rollback' && requestedVersion) {
    const localTarget = findRelease({ version: requestedVersion });
    if (localTarget) {
      env.YARD_BUNDLE = localTarget;
    } else {
      writeProgress({ phase: 'checking', version: requestedVersion, kind: 'rollback' });
      const targetManifest = await manifest(feed, undefined, fetch, requestedVersion);
      env.YARD_BUNDLE = await ensureRelease(targetManifest, 'rollback');
    }
    if (!dry) mkdirSync(cwd, { recursive: true });
    execFileSync(process.execPath, [join(here, 'service.ts'), 'update', ...serviceArgs], {
      cwd: existsSync(cwd) ? cwd : here,
      env,
      stdio: 'inherit',
    });
    return;
  }

  if (['status', 'doctor', 'check', 'update', 'install', 'download', 'apply', 'versions'].includes(command)) {
    try {
      const latest = await manifest(feed, undefined, fetch, requestedVersion);
      const delta = version && stable.test(version) ? compare(latest.version, version) : 1;
      console.log({ installed: version, latest: latest.version, updateAvailable: delta > 0, notes: latest.notes });
      if (!dry && !requestedVersion) {
        mkdirSync(root, { recursive: true, mode: 0o700 });
        writeFileSync(
          join(root, 'checked.json'),
          JSON.stringify({ feed, version: latest.version, commit: latest.commit, node: latest.node, notes: latest.notes }),
        );
      }
      if (command === 'check') return;
      if (['update', 'install', 'download', 'apply'].includes(command) && !(command === 'install' && version)) {
        if (delta < 0 && !requestedVersion) throw Error('Use rollback to downgrade');
        if (dry) return;
        if (!process.env.YARD_CLIENT_LOCK) {
          mkdirSync(root, { recursive: true, mode: 0o700 });
          execFileSync(
            'flock',
            [join(root, 'client.lock'), process.execPath, '--use-env-proxy', ...process.argv.slice(1)],
            { stdio: 'inherit', env: { ...process.env, YARD_CLIENT_LOCK: '1' } },
          );
          return;
        }
        if (command === 'download' && delta <= 0 && !requestedVersion) return;
        if (command === 'apply') {
          const target = findRelease({ version: latest.version, commit: latest.commit });
          if (!target) throw Error('No downloaded release matches v' + latest.version + '. Download it first.');
          env.YARD_BUNDLE = target;
        } else {
          env.YARD_BUNDLE = await ensureRelease(latest, requestedVersion && delta < 0 ? 'rollback' : 'update');
          if (command === 'download') return;
        }
      }
    } catch (error) {
      // Do not overwrite the detailed failure written by the locked child with a generic flock wrapper error.
      const existingProgress = process.env.YARD_UPDATE_PROGRESS_FILE && existsSync(process.env.YARD_UPDATE_PROGRESS_FILE)
        ? read(process.env.YARD_UPDATE_PROGRESS_FILE)
        : '';
      if (!existingProgress.includes('"phase":"failed"')) {
        writeProgress({
          phase: 'failed',
          error: error instanceof Error ? error.message : String(error),
        });
      }
      if (!['status', 'doctor', 'versions'].includes(command) && !(command === 'install' && version)) throw error;
      console.warn('Update source unavailable:', String(error));
    }
  }
  if (!dry) mkdirSync(cwd, { recursive: true });
  const action = command === 'apply' ? 'update' : command;
  execFileSync(process.execPath, [join(here, 'service.ts'), action, ...serviceArgs], {
    cwd: existsSync(cwd) ? cwd : here,
    env,
    stdio: 'inherit',
  });
}
if (import.meta.main) await main();
