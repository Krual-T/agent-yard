import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { readFile, unlink } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import {
  compareSemver,
  findRelease,
  getReleasesDir,
  github,
  isStableSemver,
  listLocalReleases,
  listRecentGitHubReleases,
  source,
  verifyReleasePreflight,
  yardDataRoot,
  type UpdatePhase,
} from './updates.ts';

export interface RollbackVersionItem {
  version: string;
  commit?: string;
  publishedAt?: string;
  htmlUrl?: string;
  local: boolean;
}

export interface UpdateSnapshot {
  status: 'idle' | 'running' | 'succeeded' | 'failed';
  phase: UpdatePhase;
  error?: string;
  received?: number;
  total?: number;
  version?: string;
  stagedVersion?: string;
  stagedCommit?: string;
  stagedKind?: 'update' | 'rollback';
  stagedDir?: string;
}

interface IdempotencyEntry {
  expiresAt: number;
  statusCode: number;
  body: Record<string, unknown>;
}

const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const MAX_ROLLBACK_VERSIONS = 3;

export interface UpdateManagerOptions {
  dataDir: string;
  projectRoot: string;
  bootId: string;
  supervised: boolean;
  systemFetch?: typeof fetch;
  requestSupervisorReload?: (targetDir: string, previousDir?: string) => Promise<void> | void;
}

export class UpdateManager {
  private readonly dataDir: string;
  private readonly projectRoot: string;
  private readonly bootId: string;
  private readonly supervised: boolean;
  private readonly systemFetch: typeof fetch;
  private readonly requestSupervisorReload?: (targetDir: string, previousDir?: string) => Promise<void> | void;
  private readonly idempotency = new Map<string, IdempotencyEntry>();
  private activeOperationId?: string;
  private progressFile?: string;
  private state: UpdateSnapshot = { status: 'idle', phase: 'idle' };
  private remoteRollbackCache?: { expiresAt: number; items: Array<{ version: string; commit?: string; publishedAt?: string; htmlUrl?: string }> };

  constructor(options: UpdateManagerOptions) {
    this.dataDir = options.dataDir;
    this.projectRoot = options.projectRoot;
    this.bootId = options.bootId;
    this.supervised = options.supervised;
    this.systemFetch = options.systemFetch ?? fetch;
    this.requestSupervisorReload = options.requestSupervisorReload;
  }

  private pruneIdempotency() {
    const now = Date.now();
    for (const [key, entry] of this.idempotency) {
      if (entry.expiresAt <= now) this.idempotency.delete(key);
    }
  }

  private normalizeKey(raw: string | string[] | undefined, scope: string): string | undefined {
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (!value) return undefined;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 128) return undefined;
    return `${scope}:${trimmed}`;
  }

  lookupIdempotent(rawKey: string | string[] | undefined, scope: string): IdempotencyEntry | undefined {
    this.pruneIdempotency();
    const key = this.normalizeKey(rawKey, scope);
    if (!key) return undefined;
    const hit = this.idempotency.get(key);
    return hit && hit.expiresAt > Date.now() ? hit : undefined;
  }

  private rememberIdempotent(
    rawKey: string | string[] | undefined,
    scope: string,
    statusCode: number,
    body: Record<string, unknown>,
  ) {
    const key = this.normalizeKey(rawKey, scope);
    if (!key) return;
    this.idempotency.set(key, { expiresAt: Date.now() + IDEMPOTENCY_TTL_MS, statusCode, body });
  }

  isRunning(): boolean {
    return this.state.status === 'running' || Boolean(this.activeOperationId);
  }

  async readState(): Promise<UpdateSnapshot> {
    if (this.state.status === 'running' && this.progressFile && existsSync(this.progressFile)) {
      try {
        const progress = JSON.parse(await readFile(this.progressFile, 'utf8')) as Partial<UpdateSnapshot> & {
          commit?: string;
          kind?: 'update' | 'rollback';
        };
        this.state = {
          ...this.state,
          ...(progress.phase ? { phase: progress.phase } : {}),
          ...(typeof progress.received === 'number' ? { received: progress.received } : {}),
          ...(typeof progress.total === 'number' ? { total: progress.total } : {}),
          ...(typeof progress.version === 'string' ? { version: progress.version } : {}),
          ...(typeof progress.error === 'string' ? { error: progress.error } : {}),
        };
      } catch {
        /* Ignore partial JSON writes while child flushes progress. */
      }
    }
    return { ...this.state };
  }

  notifyReloadFailed(error: string) {
    this.activeOperationId = undefined;
    this.state = {
      ...this.state,
      status: 'failed',
      phase: 'failed',
      error,
    };
  }

  private resolveCurrentVersion(): string {
    try {
      const parsed = JSON.parse(readFileSync(join(this.projectRoot, '.local/version.json'), 'utf8'));
      if (typeof parsed.version === 'string' && parsed.version) return parsed.version;
    } catch {}
    return '0.0.0';
  }

  private candidateReleasesDirs(): string[] {
    const dirs = new Set<string>([getReleasesDir()]);
    // Support tests/deployments whose dataDir itself or its parent holds releases/
    const direct = join(this.dataDir, 'releases');
    if (existsSync(direct)) dirs.add(direct);
    return [...dirs];
  }

  findLocalRelease(query: { version: string; commit?: string }): string | undefined {
    for (const dir of this.candidateReleasesDirs()) {
      const found = findRelease(query, dir);
      if (found) return found;
    }
    return undefined;
  }

  async listRollbackVersions(refresh = false): Promise<{
    currentVersion: string;
    offline?: boolean;
    versions: RollbackVersionItem[];
  }> {
    const currentVersion = this.resolveCurrentVersion();
    const byVersion = new Map<string, RollbackVersionItem>();

    for (const dir of this.candidateReleasesDirs()) {
      for (const entry of listLocalReleases(dir)) {
        if (!isStableSemver(entry.version)) continue;
        if (compareSemver(entry.version, currentVersion) >= 0) continue;
        if (!byVersion.has(entry.version)) {
          byVersion.set(entry.version, {
            version: entry.version,
            commit: entry.commit,
            publishedAt: entry.publishedAt,
            local: true,
          });
        }
      }
    }

    let offline = false;
    const feed = source();
    if (feed === github) {
      try {
        if (!refresh && this.remoteRollbackCache && this.remoteRollbackCache.expiresAt > Date.now()) {
          for (const item of this.remoteRollbackCache.items) {
            if (compareSemver(item.version, currentVersion) >= 0) continue;
            const existing = byVersion.get(item.version);
            if (existing) {
              existing.publishedAt ??= item.publishedAt;
              existing.htmlUrl ??= item.htmlUrl;
            } else {
              byVersion.set(item.version, {
                version: item.version,
                commit: item.commit,
                publishedAt: item.publishedAt,
                htmlUrl: item.htmlUrl,
                local: false,
              });
            }
          }
        } else {
          const remote = await listRecentGitHubReleases(this.systemFetch, 15);
          this.remoteRollbackCache = { expiresAt: Date.now() + 10 * 60 * 1000, items: remote };
          for (const item of remote) {
            if (compareSemver(item.version, currentVersion) >= 0) continue;
            const existing = byVersion.get(item.version);
            if (existing) {
              existing.publishedAt ??= item.publishedAt;
              existing.htmlUrl ??= item.htmlUrl;
            } else {
              byVersion.set(item.version, {
                version: item.version,
                commit: item.commit,
                publishedAt: item.publishedAt,
                htmlUrl: item.htmlUrl,
                local: false,
              });
            }
          }
        }
      } catch {
        offline = true;
      }
    } else {
      offline = true;
    }

    const versions = [...byVersion.values()]
      .sort((a, b) => compareSemver(b.version, a.version))
      .slice(0, MAX_ROLLBACK_VERSIONS);

    return { currentVersion, ...(offline ? { offline: true } : {}), versions };
  }

  startDownload(
    command: 'download' | 'update',
    idempotencyKey?: string | string[],
    extraArgs: string[] = [],
    kind: 'update' | 'rollback' = 'update',
    targetVersion?: string,
  ): { statusCode: number; body: Record<string, unknown> } {
    const scope = kind === 'rollback' ? `rollback:${targetVersion || 'previous'}` : `update:${command}`;
    const cached = this.lookupIdempotent(idempotencyKey, scope);
    if (cached) return { statusCode: cached.statusCode, body: cached.body };

    if (this.isRunning()) {
      return { statusCode: 409, body: { error: 'An update is already running.' } };
    }

    const operationId = 'op-' + randomUUID();
    this.activeOperationId = operationId;
    const progressFile = join(this.dataDir, 'update-progress.json');
    this.progressFile = progressFile;
    void unlink(progressFile).catch(() => {});

    this.state = {
      status: 'running',
      phase: kind === 'rollback' ? 'downloading' : 'checking',
      version: targetVersion,
      stagedKind: kind,
    };

    const child = spawn(process.execPath, [join(this.projectRoot, 'scripts/yard.ts'), command, ...extraArgs], {
      cwd: this.projectRoot,
      detached: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        YARD_CLIENT: '1',
        YARD_UPDATE_PROGRESS_FILE: progressFile,
      },
    });

    child.once('error', error => {
      this.activeOperationId = undefined;
      this.state = { ...this.state, status: 'failed', phase: 'failed', error: error.message };
    });

    child.once('exit', async code => {
      this.activeOperationId = undefined;
      let progressData: { version?: string; commit?: string; error?: string; phase?: UpdatePhase } = {};
      if (existsSync(progressFile)) {
        try {
          progressData = JSON.parse(await readFile(progressFile, 'utf8'));
        } catch {}
      }
      if (code === 0) {
        const resolvedVersion = progressData.version ?? targetVersion ?? this.state.version;
        const resolvedDir = resolvedVersion
          ? this.findLocalRelease({ version: resolvedVersion, commit: progressData.commit })
          : undefined;
        this.state = {
          status: 'succeeded',
          phase: 'ready',
          version: resolvedVersion,
          stagedVersion: resolvedVersion,
          stagedCommit: progressData.commit,
          stagedKind: kind,
          stagedDir: resolvedDir,
        };
        return;
      }
      this.state = {
        ...this.state,
        status: 'failed',
        phase: 'failed',
        error: progressData.error || 'Update exited with code ' + code,
      };
    });
    child.unref();

    const body: Record<string, unknown> = {
      status: 'running',
      phase: this.state.phase,
      operationId,
      ...(targetVersion ? { version: targetVersion } : {}),
    };
    this.rememberIdempotent(idempotencyKey, scope, 202, body);
    return { statusCode: 202, body };
  }

  async startRollback(
    requestedVersion: string | undefined,
    idempotencyKey?: string | string[],
  ): Promise<{ statusCode: number; body: Record<string, unknown> }> {
    const version = requestedVersion?.trim().replace(/^v/, '') || '';
    const scope = `rollback:${version || 'previous'}`;
    const cached = this.lookupIdempotent(idempotencyKey, scope);
    if (cached) return { statusCode: cached.statusCode, body: cached.body };

    if (this.isRunning()) {
      return { statusCode: 409, body: { error: 'An update is already running.' } };
    }

    if (!version) {
      const prevLink = join(yardDataRoot(), 'previous');
      if (!existsSync(prevLink)) {
        return { statusCode: 400, body: { error: 'No previous local release found.' } };
      }
      let prevDir: string;
      let prevVersion = '';
      let prevCommit: string | undefined;
      try {
        prevDir = realpathSync(prevLink);
        const manifestData = JSON.parse(readFileSync(join(prevDir, 'manifest.json'), 'utf8'));
        prevVersion = manifestData.version || '';
        prevCommit = manifestData.commit;
      } catch {
        return { statusCode: 400, body: { error: 'Invalid previous local release.' } };
      }
      const operationId = 'op-' + randomUUID();
      this.state = {
        status: 'succeeded',
        phase: 'ready',
        version: prevVersion,
        stagedVersion: prevVersion,
        stagedCommit: prevCommit,
        stagedKind: 'rollback',
        stagedDir: prevDir,
      };
      const body: Record<string, unknown> = {
        status: 'ready',
        needRestart: true,
        version: prevVersion,
        local: true,
        operationId,
      };
      this.rememberIdempotent(idempotencyKey, scope, 200, body);
      return { statusCode: 200, body };
    }

    const { versions } = await this.listRollbackVersions(false);
    const match = versions.find(item => item.version === version);
    if (!match) {
      return { statusCode: 400, body: { error: 'Version is not in the allowed rollback list.' } };
    }

    const localDir = this.findLocalRelease({ version: match.version, commit: match.commit }) ??
      this.findLocalRelease({ version: match.version });
    if (localDir) {
      try {
        // Run preflight if release includes a runnable server entry; allow minimal test fixtures.
        if (existsSync(join(localDir, '.local', 'host-server.mjs'))) {
          await verifyReleasePreflight(localDir);
        }
      } catch (error) {
        return {
          statusCode: 400,
          body: { error: error instanceof Error ? error.message : String(error) },
        };
      }
      const operationId = 'op-' + randomUUID();
      this.state = {
        status: 'succeeded',
        phase: 'ready',
        version: match.version,
        stagedVersion: match.version,
        stagedCommit: match.commit,
        stagedKind: 'rollback',
        stagedDir: localDir,
      };
      const body: Record<string, unknown> = {
        status: 'ready',
        needRestart: true,
        version: match.version,
        local: true,
        operationId,
      };
      this.rememberIdempotent(idempotencyKey, scope, 200, body);
      return { statusCode: 200, body };
    }

    return this.startDownload('download', idempotencyKey, ['--version', match.version], 'rollback', match.version);
  }

  startRestart(
    requested: { version?: string; commit?: string; kind?: 'update' | 'rollback' },
    idempotencyKey?: string | string[],
  ): { statusCode: number; body: Record<string, unknown> } {
    const scope = `restart:${requested.version || this.state.stagedVersion || 'latest'}`;
    const cached = this.lookupIdempotent(idempotencyKey, scope);
    if (cached) return { statusCode: cached.statusCode, body: cached.body };

    if (this.isRunning()) {
      return { statusCode: 409, body: { error: 'An update is already running.' } };
    }

    let targetVersion = requested.version?.trim().replace(/^v/, '') || this.state.stagedVersion || this.state.version;
    let targetCommit = requested.commit?.trim() || this.state.stagedCommit;
    let targetDir: string | undefined;

    if (!targetVersion && !targetCommit) {
      // Fall back to locally saved checked.json (pure local disk read, zero network).
      try {
        const saved = JSON.parse(readFileSync(join(yardDataRoot(), 'checked.json'), 'utf8'));
        if (typeof saved.version === 'string') targetVersion = saved.version;
        if (typeof saved.commit === 'string') targetCommit = saved.commit;
      } catch {}
    }

    if (this.state.stagedDir && existsSync(this.state.stagedDir) && (!targetVersion || targetVersion === this.state.stagedVersion)) {
      targetDir = this.state.stagedDir;
    } else if (targetVersion || targetCommit) {
      targetDir = this.findLocalRelease({ version: targetVersion || '', commit: targetCommit });
      if (!targetDir && targetVersion) {
        targetDir = this.findLocalRelease({ version: targetVersion });
      }
    }

    if (!targetDir) {
      return {
        statusCode: 409,
        body: { error: 'No downloaded release matches the target version. Download it first.' },
      };
    }

    if (!targetVersion) {
      try {
        const manifestData = JSON.parse(readFileSync(join(targetDir, 'manifest.json'), 'utf8'));
        targetVersion = manifestData.version;
      } catch {}
    }

    const operationId = 'op-' + randomUUID();
    this.activeOperationId = operationId;
    this.state = {
      ...this.state,
      status: 'running',
      phase: 'restarting',
      version: targetVersion,
      stagedVersion: targetVersion,
      stagedCommit: targetCommit,
      stagedKind: requested.kind ?? this.state.stagedKind ?? 'update',
      stagedDir: targetDir,
      error: undefined,
    };

    const body: Record<string, unknown> = {
      status: 'restarting',
      bootId: this.bootId,
      supervised: this.supervised,
      operationId,
      targetVersion: targetVersion || 'unknown',
    };
    this.rememberIdempotent(idempotencyKey, scope, 202, body);

    const resolvedTarget = targetDir;
    const previousDir = this.projectRoot;
    setTimeout(() => {
      if (this.supervised && this.requestSupervisorReload) {
        void Promise.resolve(this.requestSupervisorReload(resolvedTarget, previousDir)).catch(error => {
          this.notifyReloadFailed(error instanceof Error ? error.message : String(error));
        });
        return;
      }
      const child = spawn(
        process.execPath,
        [join(this.projectRoot, 'scripts/yard.ts'), 'apply', '--local-dir', resolvedTarget],
        {
          cwd: this.projectRoot,
          detached: true,
          stdio: 'ignore',
          env: { ...process.env, YARD_CLIENT: '1' },
        },
      );
      child.once('error', error => {
        this.notifyReloadFailed(error.message);
      });
      child.once('exit', code => {
        this.activeOperationId = undefined;
        if (code !== 0) {
          this.notifyReloadFailed('Restart helper exited with code ' + code);
        }
      });
      child.unref();
    }, 100).unref();

    return { statusCode: 202, body };
  }
}
