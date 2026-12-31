import { spawn } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { accessSync, constants, realpathSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, open, readdir, rename, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

export interface WordPdfConvertInput {
  sourcePath: string;
  outputPdfPath: string;
  signal: AbortSignal;
}
export type WordPdfRunner = (input: WordPdfConvertInput) => Promise<void>;
export interface WordPdfServiceOptions {
  cacheDir: string;
  libreOfficeBin?: string | null;
  runner?: WordPdfRunner;
  maxConcurrent?: number;
  timeoutMs?: number;
  maxCacheBytes?: number;
  maxCacheEntries?: number;
}
export interface WordPdfResult {
  pdfPath: string;
  sizeBytes: number;
  revision: string;
  cached: boolean;
}
export interface WordPdfResolveInput {
  hostId: string;
  target: string;
  mtimeMs: number;
  sizeBytes: number;
  readSource: () => Promise<Buffer>;
  signal?: AbortSignal;
}
export interface WordPdfService {
  isAvailable(): boolean;
  resolve(input: WordPdfResolveInput): Promise<WordPdfResult>;
  close(): void;
}
export type WordPdfUnavailableReason = 'disabled' | 'not-installed' | 'timeout' | 'failed';
export class WordPdfUnavailableError extends Error {
  readonly reason: WordPdfUnavailableReason;
  readonly status: 501 | 503;
  constructor(reason: WordPdfUnavailableReason) {
    super(`Word PDF preview unavailable: ${reason}`);
    this.reason = reason;
    this.status = reason === 'disabled' || reason === 'not-installed' ? 501 : 503;
  }
}

function hasWriterComponent(binPath: string): boolean {
  try {
    const dir = dirname(realpathSync(binPath));
    // Split Linux packages (e.g. Debian/Ubuntu libreoffice-core without libreoffice-writer)
    // provide soffice.bin but lack libswlo.so / swriter and cannot convert .docx files.
    accessSync(join(dir, 'soffice.bin'), constants.F_OK);
    try { accessSync(join(dir, 'libswlo.so'), constants.F_OK); return true; } catch {
      try { accessSync(join(dir, 'swriter'), constants.F_OK); return true; } catch { return false; }
    }
  } catch {
    return true;
  }
}

function executable(bin?: string | null) {
  if (bin === null) return;
  const override = bin ?? process.env.YARD_LIBREOFFICE_BIN;
  for (const name of override ? [override] : ['soffice', 'libreoffice']) {
    const paths = name.includes('/') ? [name] : (process.env.PATH ?? '').split(delimiter).filter(Boolean).map(dir => join(dir, name));
    for (const path of paths) {
      try {
        accessSync(path, constants.X_OK);
        if (!override && !hasWriterComponent(path)) continue;
        return path;
      } catch { /* keep searching */ }
    }
  }
}

function runOffice(bin: string, dir: string, input: WordPdfConvertInput) {
  return new Promise<void>((resolve, reject) => {
    const group = process.platform !== 'win32';
    const child = spawn(bin, [`-env:UserInstallation=${pathToFileURL(join(dir, 'profile')).href}`,
      '--headless', '--nologo', '--nodefault', '--nofirststartwizard', '--norestore', '--convert-to', 'pdf',
      '--outdir', join(dir, 'out'), input.sourcePath], { stdio: 'ignore', detached: group });
    const kill = () => {
      if (!child.pid) return;
      try { process.kill(group ? -child.pid : child.pid, 'SIGKILL'); } catch { /* already exited */ }
    };
    input.signal.addEventListener('abort', kill, { once: true });
    child.once('error', reject);
    child.once('close', code => {
      input.signal.removeEventListener('abort', kill);
      if (code === 0) resolve(); else reject(Object.assign(new Error('Conversion failed'), { exitCode: code }));
    });
  });
}

async function pdfSize(path: string) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const header = Buffer.alloc(5);
    await file.read(header);
    return header.toString() === '%PDF-' ? (await file.stat()).size : 0;
  } finally { await file.close(); }
}

interface Flight { controller: AbortController; users: number; result: Promise<WordPdfResult> }

export function createWordPdfService(options: WordPdfServiceOptions): WordPdfService {
  const { cacheDir, runner, maxConcurrent = 2, timeoutMs = 30_000, maxCacheBytes = 256 * 1024 * 1024, maxCacheEntries = 64 } = options;
  const disabled = process.env.YARD_WORD_PDF === '0' && !runner;
  let bin = disabled || runner ? undefined : executable(options.libreOfficeBin);
  const flights = new Map<string, Flight>();
  const queue: Array<() => void> = [];
  let closed = false, active = 0;
  // Re-probe lazily if Writer was not yet installed at startup so installing
  // libreoffice-writer takes effect without restarting Yard.
  const currentBin = () => {
    if (disabled || closed || runner) return undefined;
    if (!bin) bin = executable(options.libreOfficeBin);
    return bin;
  };
  const isAvailable = () => !closed && !disabled && !!(runner || currentBin());

  // Serialize only the short commit/eviction phase, never Office or SSH I/O.
  let cacheUpdates = Promise.resolve();
  let lastAccess = 0;
  function updateCache<T>(action: () => Promise<T>) {
    const result = cacheUpdates.then(action);
    cacheUpdates = result.then(() => {}, () => {});
    return result;
  }
  async function touch(path: string) {
    lastAccess = Math.max(Date.now(), lastAccess + 1);
    const time = new Date(lastAccess);
    await utimes(path, time, time);
  }
  async function prune(current: string) {
    const names = (await readdir(cacheDir)).filter(name => /^[a-f0-9]{64}\.pdf$/.test(name));
    const entries = await Promise.all(names.map(async name => {
      const path = join(cacheDir, name);
      const info = await stat(path).catch(() => null);
      return { path, time: path === current ? Infinity : info?.mtimeMs ?? 0, size: info?.size ?? 0 };
    }));
    let total = entries.reduce((sum, item) => sum + item.size, 0), count = entries.length;
    for (const item of entries.sort((a, b) => a.time - b.time)) {
      if (count <= maxCacheEntries && total <= maxCacheBytes || item.path === current) break;
      await rm(item.path, { force: true });
      total -= item.size; count--;
    }
  }

  async function convert(input: WordPdfResolveInput, key: string, controller: AbortController): Promise<WordPdfResult> {
    const { signal } = controller;
    const pdfPath = join(cacheDir, key + '.pdf'), revision = `${input.mtimeMs}-${input.sizeBytes}`;
    const cachedSize = await updateCache(async () => {
      const size = await pdfSize(pdfPath).catch(() => 0);
      if (size) await touch(pdfPath);
      return size;
    });
    if (cachedSize) return { pdfPath, revision, sizeBytes: cachedSize, cached: true };
    if (active >= Math.max(1, maxConcurrent)) await new Promise<void>(resolve => queue.push(resolve));
    active++;
    const start = Date.now(), temp = `${pdfPath}.tmp.${randomUUID()}`;
    let dir: string | undefined, timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    try {
      signal.throwIfAborted();
      await mkdir(cacheDir, { recursive: true, mode: 0o700 });
      dir = await mkdtemp(join(tmpdir(), 'yard-lo-'));
      const sourcePath = join(dir, 'source' + extname(input.target)), outputPdfPath = join(dir, 'out', 'source.pdf');
      await mkdir(join(dir, 'out'));
      const aborted = new Promise<never>((_, reject) => {
        if (signal.aborted) reject(signal.reason);
        else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
      const source = await Promise.race([input.readSource(), aborted]);
      await writeFile(sourcePath, source, { signal });
      signal.throwIfAborted();
      const job = { sourcePath, outputPdfPath, signal };
      // The native runner must reap the process before its profile is removed.
      if (runner) await Promise.race([runner(job), aborted]); else await runOffice(currentBin()!, dir, job);
      signal.throwIfAborted();
      await copyFile(outputPdfPath, temp, constants.COPYFILE_EXCL);
      const sizeBytes = await pdfSize(temp);
      if (!sizeBytes || sizeBytes > maxCacheBytes || maxCacheEntries < 1) throw new Error('Invalid or oversized PDF');
      await updateCache(async () => {
        signal.throwIfAborted();
        await touch(temp);
        await rename(temp, pdfPath);
        await prune(pdfPath);
      });
      return { pdfPath, revision, sizeBytes, cached: false };
    } catch (error) {
      const reason = timedOut ? 'timeout' : 'failed';
      const code = (error as { exitCode?: number } | null)?.exitCode;
      console.warn(`word-pdf reason=${reason} ms=${Date.now() - start} exit=${Number.isInteger(code) ? code : '-'}`);
      throw new WordPdfUnavailableError(reason);
    } finally {
      clearTimeout(timer);
      try {
        await Promise.all([rm(temp, { force: true }), dir && rm(dir, { recursive: true, force: true })]);
      } finally { active--; queue.shift()?.(); }
    }
  }

  async function resolve(input: WordPdfResolveInput) {
    if (!isAvailable()) throw new WordPdfUnavailableError(disabled || closed ? 'disabled' : 'not-installed');
    const { hostId, target, mtimeMs, sizeBytes, signal } = input;
    signal?.throwIfAborted();
    const key = createHash('sha256').update(`${hostId}\0${target}\0${mtimeMs}\0${sizeBytes}`).digest('hex');
    let flight = flights.get(key);
    if (!flight) {
      const controller = new AbortController();
      const result = convert(input, key, controller).finally(() => {
        if (flights.get(key)?.controller === controller) flights.delete(key);
      });
      flight = { controller, result, users: 0 };
      flights.set(key, flight);
    }
    flight.users++;
    let abort: (() => void) | undefined;
    try {
      if (!signal) return await flight.result;
      const canceled = new Promise<never>((_, reject) => {
        abort = () => reject(signal.reason);
        signal.addEventListener('abort', abort, { once: true });
      });
      return await Promise.race([flight.result, canceled]);
    } finally {
      if (abort) signal!.removeEventListener('abort', abort);
      if (--flight.users === 0 && signal?.aborted) {
        flight.controller.abort();
        if (flights.get(key) === flight) flights.delete(key);
      }
    }
  }
  return { isAvailable, resolve, close() {
    closed = true;
    for (const flight of flights.values()) flight.controller.abort();
  } };
}
