import * as React from 'react';
import { newerVersion } from '../../platform/version.ts';

export type UpdatePhase =
  | 'idle'
  | 'checking'
  | 'downloading'
  | 'verifying'
  | 'extracting'
  | 'preflight'
  | 'ready'
  | 'restarting'
  | 'succeeded'
  | 'failed';

export interface YardVersionInfo {
  version?: string;
  latest?: string;
  notes?: string;
  url?: string;
  commit?: string;
  node?: string;
  offline?: boolean;
  bootId?: string;
  supervised?: boolean;
  downloaded?: boolean;
  updating?: boolean;
  updateStatus?: 'idle' | 'running' | 'succeeded' | 'failed';
  updatePhase?: UpdatePhase;
  updateError?: string;
  updateReceived?: number;
  updateTotal?: number;
  updateVersion?: string;
  stagedVersion?: string;
  stagedCommit?: string;
  stagedKind?: 'update' | 'rollback';
}

export interface RollbackVersionItem {
  version: string;
  commit?: string;
  publishedAt?: string;
  htmlUrl?: string;
  local: boolean;
}

export function updatePhaseLabel(phase: UpdatePhase, percent?: number): string {
  switch (phase) {
    case 'checking':
      return 'Checking for updates…';
    case 'downloading':
      return percent === undefined ? 'Downloading update…' : `Downloading update ${percent}%`;
    case 'verifying':
      return 'Verifying checksum…';
    case 'extracting':
      return 'Extracting release…';
    case 'preflight':
      return 'Running preflight check…';
    case 'ready':
      return 'Ready to restart';
    case 'restarting':
      return 'Restarting Agent Yard…';
    case 'succeeded':
      return 'Update ready';
    case 'failed':
      return 'Update failed';
    default:
      return '';
  }
}

export interface BootHealthPollerOptions {
  previousBootId?: string;
  healthUrl?: string;
  fetch?: typeof fetch;
  onReload: () => void;
  intervalMs?: number;
  initialDelayMs?: number;
  deadlineMs?: number;
  probeTimeoutMs?: number;
}

export interface BootHealthPoller {
  tick(): Promise<boolean>;
  run(): Promise<void>;
  stop(): void;
}

/**
 * Polls pure-local GET /api/yard/health and triggers onReload once the
 * X-Yard-Boot-ID header rotates to a new worker instance.
 */
export function createBootHealthPoller(options: BootHealthPollerOptions): BootHealthPoller {
  const fetcher = options.fetch ?? globalThis.fetch;
  const healthUrl = options.healthUrl ?? '/api/yard/health';
  const intervalMs = options.intervalMs ?? 400;
  const initialDelayMs = options.initialDelayMs ?? Math.min(400, intervalMs);
  const deadlineMs = options.deadlineMs ?? 30_000;
  const probeTimeoutMs = options.probeTimeoutMs ?? 2_500;

  let baselineBootId = options.previousBootId;
  let stopped = false;
  let reloaded = false;
  let activeController: AbortController | undefined;

  const stop = () => {
    stopped = true;
    activeController?.abort();
    activeController = undefined;
  };

  const tick = async (): Promise<boolean> => {
    if (stopped || reloaded) return reloaded;
    const controller = new AbortController();
    activeController = controller;
    const timer = setTimeout(() => controller.abort(), probeTimeoutMs);
    try {
      const response = await fetcher(healthUrl, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) return false;
      const headerBootId = response.headers.get('X-Yard-Boot-ID') || undefined;
      let body: { status?: string; bootId?: string } | undefined;
      try {
        body = (await response.json()) as { status?: string; bootId?: string };
      } catch {
        return false;
      }
      if (body?.status !== 'ok') return false;
      const observedBootId = headerBootId || body.bootId;
      if (!observedBootId) return false;
      if (!baselineBootId) {
        baselineBootId = observedBootId;
        return false;
      }
      if (observedBootId !== baselineBootId) {
        reloaded = true;
        stop();
        options.onReload();
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
      if (activeController === controller) activeController = undefined;
    }
  };

  const run = async (): Promise<void> => {
    const deadline = Date.now() + deadlineMs;
    if (initialDelayMs > 0 && !stopped) {
      await new Promise<void>(resolve => setTimeout(resolve, Math.min(initialDelayMs, deadlineMs)));
    }
    while (!stopped && !reloaded) {
      const done = await tick();
      if (done || stopped) return;
      if (Date.now() >= deadline) {
        stop();
        throw new Error('Agent Yard did not finish restarting in time. Reload the page to check.');
      }
      const remaining = deadline - Date.now();
      await new Promise<void>(resolve => setTimeout(resolve, Math.max(1, Math.min(intervalMs, remaining))));
    }
  };

  return { tick, run, stop };
}

interface SharedUpdateStoreState {
  info: YardVersionInfo;
  checking: boolean;
  restarting: boolean;
  busy: boolean;
  error?: string;
  rollbackVersions: RollbackVersionItem[];
  rollbackLoading: boolean;
  rollbackError?: string;
  rollbackOffline?: boolean;
}

let sharedState: SharedUpdateStoreState = {
  info: {},
  checking: false,
  restarting: false,
  busy: false,
  rollbackVersions: [],
  rollbackLoading: false,
};

const listeners = new Set<() => void>();
let activePoller: BootHealthPoller | undefined;
let progressTimer: ReturnType<typeof setInterval> | undefined;
let hourlyTimer: ReturnType<typeof setInterval> | undefined;
let initialized = false;

function emitStore() {
  for (const listener of listeners) listener();
}

function setStore(patch: Partial<SharedUpdateStoreState>) {
  sharedState = { ...sharedState, ...patch };
  emitStore();
}

function syncProgressPolling() {
  const running = sharedState.info.updateStatus === 'running' && !sharedState.restarting;
  if (running && !progressTimer) {
    progressTimer = setInterval(() => {
      void fetch('/api/yard/version?local=1', { cache: 'no-store' })
        .then(res => (res.ok ? res.json() : undefined))
        .then((next: YardVersionInfo | undefined) => {
          if (!next) return;
          const error = next.updateStatus === 'failed' ? next.updateError || 'Update failed.' : sharedState.error;
          setStore({ info: next, error });
          if (next.updateStatus !== 'running' && progressTimer) {
            clearInterval(progressTimer);
            progressTimer = undefined;
          }
        })
        .catch(() => {});
    }, 500);
  } else if (!running && progressTimer) {
    clearInterval(progressTimer);
    progressTimer = undefined;
  }
}

async function checkUpdatesStore(refresh = false): Promise<YardVersionInfo> {
  setStore({ checking: true });
  try {
    const response = await fetch('/api/yard/version' + (refresh ? '?refresh=1' : ''), { cache: 'no-store' });
    if (!response.ok) throw new Error('Unable to check for updates.');
    const next = (await response.json()) as YardVersionInfo;
    setStore({ info: next, checking: false });
    syncProgressPolling();
    return next;
  } catch (cause) {
    setStore({
      checking: false,
      info: { ...sharedState.info, offline: true },
      error: refresh ? (cause instanceof Error ? cause.message : String(cause)) : sharedState.error,
    });
    throw cause;
  }
}

async function loadRollbackVersionsStore(refresh = false): Promise<RollbackVersionItem[]> {
  setStore({ rollbackLoading: true, rollbackError: undefined });
  try {
    const response = await fetch('/api/yard/rollback-versions' + (refresh ? '?refresh=1' : ''), { cache: 'no-store' });
    if (!response.ok) throw new Error('Unable to load rollback versions.');
    const data = (await response.json()) as { versions?: RollbackVersionItem[]; offline?: boolean };
    const versions = Array.isArray(data.versions) ? data.versions : [];
    setStore({ rollbackVersions: versions, rollbackLoading: false, rollbackOffline: data.offline });
    return versions;
  } catch (cause) {
    setStore({
      rollbackLoading: false,
      rollbackError: cause instanceof Error ? cause.message : String(cause),
    });
    return [];
  }
}

async function downloadUpdateStore(): Promise<void> {
  setStore({ busy: true, error: undefined });
  try {
    const response = await fetch('/api/yard/update/download', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `download-${sharedState.info.latest || 'latest'}-${Date.now()}`,
      },
      body: '{}',
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) throw new Error(data.error || 'Update could not start.');
    setStore({
      busy: false,
      info: {
        ...sharedState.info,
        updateStatus: 'running',
        updatePhase: 'checking',
        updateReceived: 0,
        updateTotal: undefined,
        updateError: undefined,
      },
    });
    syncProgressPolling();
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setStore({ busy: false, error: message });
    throw cause;
  }
}

async function rollbackVersionStore(version?: string): Promise<{ needRestart?: boolean }> {
  setStore({ busy: true, error: undefined, rollbackError: undefined });
  try {
    const response = await fetch('/api/yard/rollback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `rollback-${version || 'previous'}-${Date.now()}`,
      },
      body: JSON.stringify(version ? { version } : {}),
    });
    const data = (await response.json().catch(() => ({}))) as {
      error?: string;
      status?: string;
      needRestart?: boolean;
      version?: string;
    };
    if (!response.ok) throw new Error(data.error || 'Rollback could not start.');
    if (data.status === 'ready' || data.needRestart) {
      setStore({
        busy: false,
        info: {
          ...sharedState.info,
          updateStatus: 'succeeded',
          updatePhase: 'ready',
          stagedVersion: data.version || version,
          stagedKind: 'rollback',
          updateError: undefined,
        },
      });
    } else {
      setStore({
        busy: false,
        info: {
          ...sharedState.info,
          updateStatus: 'running',
          updatePhase: 'downloading',
          updateVersion: data.version || version,
          stagedKind: 'rollback',
          updateError: undefined,
        },
      });
      syncProgressPolling();
    }
    return { needRestart: data.needRestart };
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setStore({ busy: false, rollbackError: message, error: message });
    throw cause;
  }
}

async function restartYardStore(target?: { version?: string; commit?: string; kind?: 'update' | 'rollback' }): Promise<void> {
  if (sharedState.restarting) return;
  activePoller?.stop();
  setStore({ busy: true, restarting: true, error: undefined });
  try {
    const targetVersion = target?.version ?? sharedState.info.stagedVersion ?? sharedState.info.latest;
    const targetCommit = target?.commit ?? sharedState.info.stagedCommit ?? sharedState.info.commit;
    const targetKind = target?.kind ?? sharedState.info.stagedKind ?? 'update';
    const response = await fetch('/api/yard/update/restart', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `restart-${targetVersion || 'staged'}-${Date.now()}`,
      },
      body: JSON.stringify({
        ...(targetVersion ? { version: targetVersion } : {}),
        ...(targetCommit ? { commit: targetCommit } : {}),
        kind: targetKind,
      }),
    });
    const data = (await response.json().catch(() => ({}))) as { error?: string; bootId?: string };
    if (!response.ok) throw new Error(data.error || 'Update could not restart.');
    const previousBootId = data.bootId || sharedState.info.bootId;
    const poller = createBootHealthPoller({
      previousBootId,
      initialDelayMs: 400,
      intervalMs: 400,
      deadlineMs: 30_000,
      onReload: () => {
        globalThis.location?.reload();
      },
    });
    activePoller = poller;
    await poller.run();
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    setStore({ busy: false, restarting: false, error: message });
    throw cause;
  }
}

export function useYardUpdate() {
  const [, forceUpdate] = React.useReducer((x: number) => x + 1, 0);

  React.useEffect(() => {
    listeners.add(forceUpdate);
    if (!initialized) {
      initialized = true;
      void checkUpdatesStore(false).catch(() => {});
      hourlyTimer = setInterval(() => void checkUpdatesStore(false).catch(() => {}), 3_600_000);
    }
    return () => {
      listeners.delete(forceUpdate);
      if (listeners.size === 0 && hourlyTimer) {
        clearInterval(hourlyTimer);
        hourlyTimer = undefined;
        initialized = false;
      }
    };
  }, []);

  const { info, checking, restarting, busy, error, rollbackVersions, rollbackLoading, rollbackError, rollbackOffline } =
    sharedState;
  const newer = newerVersion(info.latest, info.version);
  const downloaded = newer && Boolean(info.downloaded);
  const downloading = info.updateStatus === 'running' && !restarting;
  const rollbackReady = info.stagedKind === 'rollback' && info.updatePhase === 'ready' && Boolean(info.stagedVersion);
  const readyToRestart = rollbackReady || downloaded || (info.updateStatus === 'succeeded' && Boolean(info.stagedVersion));
  const percent =
    info.updateTotal && info.updateTotal > 0
      ? Math.min(100, Math.round(((info.updateReceived ?? 0) / info.updateTotal) * 100))
      : undefined;
  const phase: UpdatePhase = restarting
    ? 'restarting'
    : info.updatePhase && info.updatePhase !== 'idle'
      ? info.updatePhase
      : downloading
        ? 'downloading'
        : readyToRestart
          ? 'ready'
          : 'idle';
  const phaseLabel = updatePhaseLabel(phase, percent);

  return {
    info,
    checking,
    restarting,
    busy,
    error: error || info.updateError,
    newer,
    downloaded,
    downloading,
    rollbackReady,
    readyToRestart,
    percent,
    phase,
    phaseLabel,
    rollbackVersions,
    rollbackLoading,
    rollbackError,
    rollbackOffline,
    check: checkUpdatesStore,
    download: downloadUpdateStore,
    restart: restartYardStore,
    rollback: rollbackVersionStore,
    loadRollbackVersions: loadRollbackVersionsStore,
    clearError: () => setStore({ error: undefined, rollbackError: undefined }),
  };
}
