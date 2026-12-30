import { createHash } from 'node:crypto';
import { execFile, fork, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, realpathSync, renameSync, rmSync, symlinkSync } from 'node:fs';
import { createServer, type AddressInfo, type Server, type Socket } from 'node:net';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

export interface SupervisorEvent {
  type:
    | 'listening'
    | 'spawning'
    | 'warmed'
    | 'quiescing'
    | 'quiesced'
    | 'activate'
    | 'ready'
    | 'draining'
    | 'drained'
    | 'reload-failed'
    | 'rollback-recovered'
    | 'legacy-handoff'
    | 'worker-exit';
  generation?: number;
  pid?: number;
  bootId?: string;
  version?: string;
  error?: string;
}

export interface SupervisorOptions {
  port: number;
  host?: string;
  dataDir: string;
  currentDir?: string;
  workerEntry?: string;
  nodeExecutable?: string;
  workerReadyTimeoutMs?: number;
  quiesceTimeoutMs?: number;
  drainTimeoutMs?: number;
  claimInstanceLock?: boolean;
  env?: NodeJS.ProcessEnv;
  event?: (evt: SupervisorEvent) => void;
}

export interface ReloadTarget {
  targetDir: string;
  previousDir?: string;
  version?: string;
  workerEntry?: string;
}

export interface SupervisorHandle {
  pid: number;
  port: number;
  url: string;
  listener: Server;
  activeBootId(): string | undefined;
  activeVersion(): string | undefined;
  activeGeneration(): number;
  reload(target: string | ReloadTarget): Promise<{ mode: 'blue-green' | 'legacy'; bootId?: string; version?: string }>;
  close(): Promise<void>;
}

interface ManagedWorker {
  child: ChildProcess;
  pid: number;
  generation: number;
  dir: string;
  entry: string;
  startedAt: number;
  accepting: boolean;
  bootId?: string;
  version?: string;
}

interface PendingSocket {
  socket: Socket;
  timer: ReturnType<typeof setTimeout>;
}

const MAX_PENDING_SOCKETS = 512;
const PENDING_SOCKET_TIMEOUT_MS = 10_000;
const MAX_CONSECUTIVE_CRASH_BOOTS = 5;
const STABLE_UPTIME_MS = 30_000;

function atomicSymlink(linkPath: string, dest: string) {
  const tmp = `${linkPath}.next.${process.pid}.${Date.now()}`;
  rmSync(tmp, { force: true });
  symlinkSync(dest, tmp);
  renameSync(tmp, linkPath);
}

function resolveWorkerEntry(dir: string, explicit?: string): string | undefined {
  if (explicit) return existsSync(explicit) ? explicit : undefined;
  const bundled = join(dir, '.local', 'host-server.mjs');
  if (existsSync(bundled)) return bundled;
  const source = join(dir, 'packages/host-server/src/server.ts');
  if (existsSync(source)) return source;
  return undefined;
}

type ProbeResult =
  | { kind: 'modern'; entry: string; version: string }
  | { kind: 'legacy'; entry: string }
  | { kind: 'invalid'; error: string };

async function probeTarget(
  targetDir: string,
  nodeExecutable: string,
  explicitEntry?: string,
): Promise<ProbeResult> {
  if (!existsSync(targetDir)) {
    return { kind: 'invalid', error: `Target directory does not exist: ${targetDir}` };
  }
  const entry = resolveWorkerEntry(targetDir, explicitEntry);
  if (!entry) {
    return { kind: 'invalid', error: `No server entry found in ${targetDir}` };
  }
  try {
    const { stdout } = await promisify(execFile)(nodeExecutable, [entry, '--check'], {
      cwd: targetDir,
      timeout: 15_000,
      encoding: 'utf8',
      env: { ...process.env, YARD_PROJECT_ROOT: targetDir, YARD_NO_SUPERVISOR: '1', YARD_WORKER: '0' },
    });
    const line = stdout.trim().split('\n').at(-1) || '';
    const parsed = JSON.parse(line) as { ok?: boolean; protocol?: string; version?: string };
    if (parsed.ok === true && parsed.protocol === 'yard-graceful-v1') {
      return { kind: 'modern', entry, version: parsed.version || 'unknown' };
    }
    return { kind: 'legacy', entry };
  } catch (error) {
    const stderr =
      error && typeof error === 'object' && 'stderr' in error ? String((error as { stderr?: unknown }).stderr || '') : '';
    const message = error instanceof Error ? error.message : String(error);
    // An older release without --check support tries to boot or complains about unknown flags rather than missing release assets.
    if (
      !existsSync(join(targetDir, '.local', 'host-server.mjs')) &&
      existsSync(join(targetDir, 'packages/host-server/src/server.ts')) &&
      !/Missing release asset/i.test(stderr + message)
    ) {
      return { kind: 'legacy', entry };
    }
    return { kind: 'invalid', error: (stderr.trim() || message).slice(0, 300) };
  }
}

export async function createSupervisor(options: SupervisorOptions): Promise<SupervisorHandle> {
  const host = options.host ?? '127.0.0.1';
  const nodeExecutable = options.nodeExecutable ?? process.execPath;
  const readyTimeoutMs =
    options.workerReadyTimeoutMs ?? (Number(process.env.YARD_WORKER_READY_TIMEOUT_MS) || 30_000);
  const quiesceTimeoutMs = options.quiesceTimeoutMs ?? 10_000;
  const drainTimeoutMs =
    options.drainTimeoutMs ?? (Number(process.env.YARD_DRAIN_TIMEOUT_MS) || 30_000);
  const emit = (evt: SupervisorEvent) => {
    try {
      options.event?.(evt);
    } catch {}
  };

  let instanceLock: Server | undefined;
  if (options.claimInstanceLock && process.platform === 'linux') {
    mkdirSync(options.dataDir, { recursive: true, mode: 0o700 });
    const key = createHash('sha256').update(realpathSync(options.dataDir)).digest('hex');
    const lock = createServer(socket => socket.destroy());
    await new Promise<void>((resolveLock, rejectLock) => {
      lock.once('error', err =>
        rejectLock(new Error('Cannot claim Yard data directory ' + options.dataDir, { cause: err })),
      );
      lock.listen('\0yard-' + key, resolveLock);
    });
    lock.unref();
    instanceLock = lock;
  }

  let generation = 0;
  let active: ManagedWorker | undefined;
  let currentDir = options.currentDir ? resolve(options.currentDir) : process.cwd();
  let currentEntry = options.workerEntry;
  let shuttingDown = false;
  let reloading = false;
  let consecutiveCrashes = 0;
  let respawnTimer: ReturnType<typeof setTimeout> | undefined;
  const draining = new Map<number, ManagedWorker>();
  const pending: PendingSocket[] = [];

  const flushPending = () => {
    while (pending.length > 0 && active?.accepting && active.child.connected) {
      const item = pending.shift()!;
      clearTimeout(item.timer);
      if (item.socket.destroyed) continue;
      try {
        active.child.send({ type: 'conn' }, item.socket as never);
      } catch {
        item.socket.destroy();
      }
    }
  };

  const enqueueSocket = (socket: Socket) => {
    if (shuttingDown || pending.length >= MAX_PENDING_SOCKETS) {
      socket.destroy();
      return;
    }
    const entry: PendingSocket = {
      socket,
      timer: setTimeout(() => {
        const idx = pending.indexOf(entry);
        if (idx >= 0) pending.splice(idx, 1);
        if (!socket.destroyed) socket.destroy();
      }, PENDING_SOCKET_TIMEOUT_MS),
    };
    entry.timer.unref();
    socket.once('close', () => {
      clearTimeout(entry.timer);
      const idx = pending.indexOf(entry);
      if (idx >= 0) pending.splice(idx, 1);
    });
    pending.push(entry);
  };

  const listener = createServer({ pauseOnConnect: true }, socket => {
    if (active?.accepting && active.child.connected) {
      try {
        active.child.send({ type: 'conn' }, socket as never);
        return;
      } catch {
        // Fall through to queue if worker IPC dropped concurrently.
      }
    }
    enqueueSocket(socket);
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    listener.once('error', rejectListen);
    listener.listen(options.port, host, resolveListen);
  });
  const boundPort = (listener.address() as AddressInfo).port;
  const url = `http://${host}:${boundPort}`;
  emit({ type: 'listening', pid: process.pid });

  const spawnWorker = (
    dir: string,
    entry: string,
    standby: boolean,
    extraEnv: NodeJS.ProcessEnv = {},
  ): ManagedWorker => {
    generation += 1;
    const gen = generation;
    const workerEnv: NodeJS.ProcessEnv = {
      ...process.env,
      ...options.env,
      ...extraEnv,
      PORT: String(boundPort),
      AGENTS_DATA_DIR: options.dataDir,
      YARD_PROJECT_ROOT: dir,
      YARD_WORKER: '1',
      YARD_STANDBY: standby ? '1' : '0',
      YARD_WORKER_GENERATION: String(gen),
      YARD_NO_SUPERVISOR: '0',
    };
    const child = fork(entry, [], {
      cwd: dir,
      execPath: nodeExecutable,
      execArgv: [],
      env: workerEnv,
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    });
    const worker: ManagedWorker = {
      child,
      pid: child.pid ?? 0,
      generation: gen,
      dir,
      entry,
      startedAt: Date.now(),
      accepting: false,
    };
    emit({ type: 'spawning', generation: gen, pid: worker.pid });

    child.on('message', (msg: Record<string, unknown>) => {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'reload' && typeof msg.targetDir === 'string') {
        const previousDir = typeof msg.previousDir === 'string' ? msg.previousDir : active?.dir;
        void handleReload({ targetDir: msg.targetDir, previousDir }).catch(err => {
          const message = err instanceof Error ? err.message : String(err);
          emit({ type: 'reload-failed', error: message, pid: active?.pid });
          if (active?.child.connected) {
            try {
              active.child.send({ type: 'reload-failed', error: message });
            } catch {}
          }
        });
      }
    });

    child.once('exit', (code, signal) => {
      emit({ type: 'worker-exit', generation: gen, pid: worker.pid });
      if (draining.delete(worker.pid)) {
        emit({ type: 'drained', generation: gen, pid: worker.pid });
        return;
      }
      if (active === worker) {
        active = undefined;
        if (shuttingDown || reloading) return;
        if (Date.now() - worker.startedAt >= STABLE_UPTIME_MS) {
          consecutiveCrashes = 0;
        }
        consecutiveCrashes += 1;
        if (consecutiveCrashes > MAX_CONSECUTIVE_CRASH_BOOTS) {
          console.error(
            `[Supervisor] Worker crashed ${consecutiveCrashes} times consecutively (code=${code}, signal=${signal}); stopping.`,
          );
          return;
        }
        const delayMs = Math.min(5_000, Math.max(0, (consecutiveCrashes - 1) * 1_000));
        respawnTimer = setTimeout(() => {
          if (shuttingDown || active || reloading) return;
          void bootInitial(currentDir, currentEntry).catch(err => {
            console.error('[Supervisor] Respawn failed:', err instanceof Error ? err.message : err);
          });
        }, delayMs);
        respawnTimer.unref();
      }
    });

    return worker;
  };

  const waitForMessage = (
    worker: ManagedWorker,
    expectedTypes: string[],
    timeoutMs: number,
  ): Promise<Record<string, unknown>> =>
    new Promise((resolveMsg, rejectMsg) => {
      let settled = false;
      const cleanup = () => {
        clearTimeout(timer);
        worker.child.off('message', onMessage);
        worker.child.off('exit', onExit);
        worker.child.off('error', onError);
      };
      const onMessage = (msg: Record<string, unknown>) => {
        if (!msg || typeof msg !== 'object') return;
        if (typeof msg.type === 'string' && expectedTypes.includes(msg.type)) {
          settled = true;
          cleanup();
          resolveMsg(msg);
        }
      };
      const onExit = (code: number | null, signal: NodeJS.Signals | null) => {
        if (settled) return;
        settled = true;
        cleanup();
        rejectMsg(
          new Error(
            `Worker gen=${worker.generation} pid=${worker.pid} exited before ${expectedTypes.join('/')} (code=${code}, signal=${signal})`,
          ),
        );
      };
      const onError = (err: Error) => {
        if (settled) return;
        settled = true;
        cleanup();
        rejectMsg(err);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        cleanup();
        rejectMsg(
          new Error(
            `Worker gen=${worker.generation} pid=${worker.pid} timed out waiting for ${expectedTypes.join('/')} after ${timeoutMs}ms`,
          ),
        );
      }, timeoutMs);
      worker.child.on('message', onMessage);
      worker.child.once('exit', onExit);
      worker.child.once('error', onError);
    });

  const terminateWorker = async (worker: ManagedWorker, graceMs = 2_000) => {
    if (worker.child.exitCode !== null || worker.child.signalCode !== null) return;
    await new Promise<void>(resolveKill => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        clearTimeout(hardTimer);
        resolveKill();
      };
      worker.child.once('exit', finish);
      try {
        worker.child.kill('SIGTERM');
      } catch {
        finish();
        return;
      }
      const hardTimer = setTimeout(() => {
        try {
          worker.child.kill('SIGKILL');
        } catch {}
        finish();
      }, graceMs);
      hardTimer.unref();
    });
  };

  const bootInitial = async (dir: string, explicitEntry?: string) => {
    const entry = resolveWorkerEntry(dir, explicitEntry);
    if (!entry) throw new Error(`No server entry found in ${dir}`);
    const worker = spawnWorker(dir, entry, false);
    try {
      const msg = await waitForMessage(worker, ['ready'], readyTimeoutMs);
      worker.bootId = typeof msg.bootId === 'string' ? msg.bootId : undefined;
      worker.version = typeof msg.version === 'string' ? msg.version : undefined;
      worker.accepting = true;
      active = worker;
      currentDir = dir;
      currentEntry = explicitEntry;
      consecutiveCrashes = 0;
      emit({
        type: 'ready',
        generation: worker.generation,
        pid: worker.pid,
        bootId: worker.bootId,
        version: worker.version,
      });
      flushPending();
      return worker;
    } catch (error) {
      await terminateWorker(worker);
      throw error;
    }
  };

  const quiesceWorker = async (worker: ManagedWorker) => {
    worker.accepting = false;
    emit({ type: 'quiescing', generation: worker.generation, pid: worker.pid });
    if (!worker.child.connected) {
      emit({ type: 'quiesced', generation: worker.generation, pid: worker.pid });
      return;
    }
    const waitQuiesced = waitForMessage(worker, ['quiesced'], quiesceTimeoutMs).catch(() => ({ type: 'quiesced' }));
    try {
      worker.child.send({ type: 'quiesce' });
    } catch {}
    await waitQuiesced;
    emit({ type: 'quiesced', generation: worker.generation, pid: worker.pid });
  };

  const scheduleDrain = (worker: ManagedWorker) => {
    draining.set(worker.pid, worker);
    emit({ type: 'draining', generation: worker.generation, pid: worker.pid });
    if (worker.child.connected) {
      try {
        worker.child.send({ type: 'drain', timeoutMs: drainTimeoutMs });
      } catch {}
    } else {
      try {
        worker.child.kill('SIGTERM');
      } catch {}
    }
    const killTimer = setTimeout(() => {
      if (draining.has(worker.pid)) {
        try {
          worker.child.kill('SIGTERM');
        } catch {}
        const hardTimer = setTimeout(() => {
          if (draining.has(worker.pid)) {
            try {
              worker.child.kill('SIGKILL');
            } catch {}
          }
        }, 5_000);
        hardTimer.unref();
      }
    }, drainTimeoutMs + 2_000);
    killTimer.unref();
  };

  const handleReload = async (
    targetInput: string | ReloadTarget,
  ): Promise<{ mode: 'blue-green' | 'legacy'; bootId?: string; version?: string }> => {
    if (shuttingDown) throw new Error('Supervisor is shutting down.');
    if (reloading) throw new Error('A reload is already in progress.');
    reloading = true;
    const target: ReloadTarget =
      typeof targetInput === 'string' ? { targetDir: targetInput } : targetInput;
    const targetDir = resolve(target.targetDir);
    const blue = active;
    const previousDir = target.previousDir ? resolve(target.previousDir) : blue?.dir ?? currentDir;
    const previousEntry = blue?.entry ?? currentEntry;
    const yardRoot = process.env.YARD_SUPERVISOR_ROOT;
    const currentLink = yardRoot ? join(yardRoot, 'current') : undefined;
    const previousLink = yardRoot ? join(yardRoot, 'previous') : undefined;

    try {
      const probe = await probeTarget(targetDir, nodeExecutable, target.workerEntry);
      if (probe.kind === 'invalid') {
        emit({ type: 'reload-failed', error: probe.error });
        throw new Error(`Preflight failed for ${targetDir}: ${probe.error}`);
      }

      if (probe.kind === 'legacy') {
        emit({ type: 'legacy-handoff', version: target.version });
        if (currentLink && previousDir !== targetDir) {
          atomicSymlink(currentLink, targetDir);
        }
        if (blue) {
          await quiesceWorker(blue);
          active = undefined;
          scheduleDrain(blue);
          await terminateWorker(blue, Math.min(5_000, drainTimeoutMs));
        }
        listener.close();
        if (instanceLock) instanceLock.close();
        const legacyChild = spawn(nodeExecutable, [probe.entry], {
          cwd: targetDir,
          env: { ...process.env, ...options.env, PORT: String(boundPort), AGENTS_DATA_DIR: options.dataDir, YARD_NO_SUPERVISOR: '1', YARD_WORKER: '0' },
          detached: true,
          stdio: 'inherit',
        });
        legacyChild.unref();
        return { mode: 'legacy' };
      }

      // Phase 1: Spawn Green in standby (Blue keeps serving traffic untouched).
      const green = spawnWorker(targetDir, probe.entry, true, target.version ? { YARD_TARGET_VERSION: target.version } : {});
      try {
        const warmedMsg = await waitForMessage(green, ['warmed', 'ready'], readyTimeoutMs);
        green.bootId = typeof warmedMsg.bootId === 'string' ? warmedMsg.bootId : undefined;
        green.version = typeof warmedMsg.version === 'string' ? warmedMsg.version : probe.version;
        emit({
          type: 'warmed',
          generation: green.generation,
          pid: green.pid,
          bootId: green.bootId,
          version: green.version,
        });
      } catch (warmupError) {
        await terminateWorker(green);
        const message = warmupError instanceof Error ? warmupError.message : String(warmupError);
        emit({ type: 'reload-failed', generation: green.generation, pid: green.pid, error: message });
        throw warmupError;
      }

      // Phase 2: Quiesce Blue (pause new dispatch to queue -> flush state & close Unix sockets).
      if (blue) {
        await quiesceWorker(blue);
      }

      // Phase 3: Activate Green strictly after Blue has quiesced.
      emit({ type: 'activate', generation: green.generation, pid: green.pid });
      try {
        const readyPromise = waitForMessage(green, ['ready'], readyTimeoutMs);
        green.child.send({ type: 'activate' });
        const readyMsg = await readyPromise;
        green.bootId = typeof readyMsg.bootId === 'string' ? readyMsg.bootId : green.bootId;
        green.version = typeof readyMsg.version === 'string' ? readyMsg.version : green.version;
      } catch (activateError) {
        await terminateWorker(green);
        const message = activateError instanceof Error ? activateError.message : String(activateError);
        emit({ type: 'reload-failed', generation: green.generation, pid: green.pid, error: message });
        // Blue was already quiesced; restore symlink and spawn a clean recovery worker from previousDir.
        if (currentLink && existsSync(previousDir)) {
          atomicSymlink(currentLink, previousDir);
        }
        if (blue) scheduleDrain(blue);
        await bootInitial(previousDir, target.workerEntry ? previousEntry : undefined);
        emit({ type: 'rollback-recovered', pid: active?.pid, bootId: active?.bootId });
        throw activateError;
      }

      // Phase 4: Promote Green, update symlinks, flush queued sockets, drain Blue.
      if (currentLink) {
        atomicSymlink(currentLink, targetDir);
        if (previousLink && previousDir && previousDir !== targetDir && existsSync(previousDir)) {
          atomicSymlink(previousLink, previousDir);
        }
      }
      green.accepting = true;
      active = green;
      currentDir = targetDir;
      currentEntry = target.workerEntry;
      consecutiveCrashes = 0;
      emit({
        type: 'ready',
        generation: green.generation,
        pid: green.pid,
        bootId: green.bootId,
        version: green.version,
      });
      flushPending();

      if (blue) {
        scheduleDrain(blue);
      }

      return { mode: 'blue-green', bootId: green.bootId, version: green.version };
    } finally {
      reloading = false;
    }
  };

  await bootInitial(currentDir, currentEntry);

  let closePromise: Promise<void> | undefined;
  const close = () => {
    closePromise ??= (async () => {
      shuttingDown = true;
      if (respawnTimer) clearTimeout(respawnTimer);
      for (const item of pending.splice(0)) {
        clearTimeout(item.timer);
        item.socket.destroy();
      }
      await new Promise<void>(resolveClose => listener.close(() => resolveClose()));
      if (instanceLock) {
        await new Promise<void>(resolveLock => instanceLock!.close(() => resolveLock()));
      }
      const workers = [...new Set([...(active ? [active] : []), ...draining.values()])];
      active = undefined;
      for (const w of workers) {
        if (w.child.connected) {
          try {
            w.child.send({ type: 'shutdown' });
          } catch {}
        }
      }
      await Promise.all(workers.map(w => terminateWorker(w, 5_000)));
    })();
    return closePromise;
  };

  return {
    pid: process.pid,
    port: boundPort,
    url,
    listener,
    activeBootId: () => active?.bootId,
    activeVersion: () => active?.version,
    activeGeneration: () => active?.generation ?? 0,
    reload: handleReload,
    close,
  };
}

const isMain =
  Boolean(process.argv[1]) &&
  (resolve(process.argv[1]) === fileURLToPath(import.meta.url) ||
    process.argv[1].endsWith('supervisor.mjs') ||
    process.argv[1].endsWith('supervisor.ts'));

if (isMain && process.env.YARD_SUPERVISOR_IMPORT_ONLY !== '1') {
  const xdgData = process.env.XDG_DATA_HOME || join(homedir(), '.local/share');
  const yardRoot = process.env.YARD_SUPERVISOR_ROOT || join(xdgData, 'agent-yard');
  process.env.YARD_SUPERVISOR_ROOT = yardRoot;
  const dataDir = process.env.AGENTS_DATA_DIR || join(yardRoot, 'data');
  const currentLink = process.env.YARD_CURRENT || join(yardRoot, 'current');
  const initialDir = existsSync(currentLink) ? realpathSync(currentLink) : dirname(dirname(fileURLToPath(import.meta.url)));
  const port = Number(process.env.PORT || 8765);

  const supervisor = await createSupervisor({
    port,
    dataDir,
    currentDir: initialDir,
    claimInstanceLock: true,
    event(evt) {
      if (evt.type === 'ready' || evt.type === 'reload-failed' || evt.type === 'rollback-recovered' || evt.type === 'legacy-handoff') {
        console.log('[Supervisor]', JSON.stringify(evt));
      }
    },
  });

  const reloadFromLink = () => {
    const target = process.env.YARD_RELOAD_DIR || (existsSync(currentLink) ? realpathSync(currentLink) : initialDir);
    void supervisor.reload({ targetDir: target }).catch(error => {
      console.error('[Supervisor] Reload failed:', error instanceof Error ? error.message : error);
    });
  };
  process.on('SIGUSR2', reloadFromLink);
  process.on('SIGHUP', reloadFromLink);

  let stopCount = 0;
  for (const signal of ['SIGTERM', 'SIGINT'] as const) {
    process.on(signal, () => {
      stopCount += 1;
      if (stopCount >= 2) {
        process.exit(1);
      }
      void supervisor.close().finally(() => process.exit(0));
    });
  }
}
