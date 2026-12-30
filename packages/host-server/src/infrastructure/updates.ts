import { execFile, spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import {
  existsSync,
  readFileSync,
  readdirSync,
  mkdirSync,
  writeFileSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import { homedir, release } from 'node:os';
import { join, resolve } from 'node:path';

export const upstream = 'https://github.com/Krual-T/agent-yard/releases';
export const github = upstream + '/latest/download';

export function yardDataRoot(): string {
  return join(process.env.XDG_DATA_HOME || join(homedir(), '.local/share'), 'agent-yard');
}

export function getReleasesDir(): string {
  return join(yardDataRoot(), 'releases');
}

const root = yardDataRoot();
export const releasesDir = join(root, 'releases');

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

export interface LocalReleaseEntry {
  dir: string;
  version: string;
  commit?: string;
  node?: string;
  tag?: string;
  publishedAt?: string;
}

export interface RemoteReleaseSummary {
  version: string;
  commit?: string;
  publishedAt?: string;
  htmlUrl?: string;
}

const STABLE_SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

export function isStableSemver(value: unknown): value is string {
  return typeof value === 'string' && STABLE_SEMVER.test(value);
}

export function compareSemver(a: string, b: string): number {
  const ma = STABLE_SEMVER.exec(a.replace(/^v/, '').split('-')[0] || '');
  const mb = STABLE_SEMVER.exec(b.replace(/^v/, '').split('-')[0] || '');
  if (!ma || !mb) return a.localeCompare(b);
  for (let i = 1; i <= 3; i++) {
    const diff = Number(ma[i]) - Number(mb[i]);
    if (diff !== 0) return diff;
  }
  return 0;
}

export function listLocalReleases(dir = getReleasesDir()): LocalReleaseEntry[] {
  if (!existsSync(dir)) return [];
  const results: LocalReleaseEntry[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    try {
      if (!existsSync(join(full, '.local/source-workspace.js'))) continue;
      const manifestData = JSON.parse(readFileSync(join(full, 'manifest.json'), 'utf8'));
      const versionFile = join(full, '.local/version.json');
      const fileVersion = existsSync(versionFile)
        ? JSON.parse(readFileSync(versionFile, 'utf8')).version
        : undefined;
      const rawVersion =
        (typeof manifestData.version === 'string' && manifestData.version) ||
        (typeof fileVersion === 'string' && fileVersion) ||
        (typeof manifestData.tag === 'string' ? manifestData.tag.replace(/^(?:agent-yard\/)?v/, '') : '');
      if (!rawVersion) continue;
      let publishedAt: string | undefined;
      try {
        publishedAt = new Date(statSync(join(full, 'manifest.json')).mtimeMs).toISOString();
      } catch {}
      results.push({
        dir: full,
        version: rawVersion,
        commit: typeof manifestData.commit === 'string' ? manifestData.commit : undefined,
        node: typeof manifestData.node === 'string' ? manifestData.node : undefined,
        tag: typeof manifestData.tag === 'string' ? manifestData.tag : undefined,
        publishedAt,
      });
    } catch {
      /* Skip incomplete or unrelated release directories. */
    }
  }
  return results;
}

/** A downloaded archive and a local `service.ts prepare` build share this directory. */
export function findRelease(releaseInfo: { version: string; commit?: string }, dir = getReleasesDir()) {
  if (!existsSync(dir)) return undefined;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = join(dir, entry.name);
    try {
      if (!existsSync(join(full, '.local/source-workspace.js'))) continue;
      const manifestData = JSON.parse(readFileSync(join(full, 'manifest.json'), 'utf8'));
      // A local --head build records the commit but a development version string.
      if (releaseInfo.commit) {
        if (manifestData.commit === releaseInfo.commit) return full;
        continue;
      }
      const versionFile = join(full, '.local/version.json');
      const version = existsSync(versionFile)
        ? JSON.parse(readFileSync(versionFile, 'utf8')).version
        : manifestData.version;
      if (
        version === releaseInfo.version ||
        manifestData.version === releaseInfo.version ||
        manifestData.tag === 'v' + releaseInfo.version ||
        manifestData.tag === 'agent-yard/v' + releaseInfo.version
      ) {
        return full;
      }
    } catch {
      /* Skip incomplete or unrelated release directories. */
    }
  }
  return undefined;
}

export function source() {
  const preference = join(yardDataRoot(), 'feed');
  return process.env.YARD_FEED || (existsSync(preference) ? readFileSync(preference, 'utf8').trim() : '') || github;
}

export type ProxySetting =
  | { mode: 'system' }
  | { mode: 'direct' }
  | { mode: 'manual'; location: 'local' | 'windows'; address: string };

export const windowsHost = /microsoft/i.test(release());

export function parseProxy(value: unknown): ProxySetting {
  if (value && typeof value === 'object' && 'mode' in value) {
    const { mode } = value;
    if (mode === 'system' || mode === 'direct') return { mode };
    if (mode === 'manual' && 'location' in value && 'address' in value && typeof value.address === 'string') {
      const { location } = value;
      if (location === 'windows' && !windowsHost) throw Error('Windows host requires WSL.');
      const address = value.address.trim();
      if (
        (location === 'local' || location === 'windows') &&
        /^https?:\/\/(?:[a-z0-9._-]+|\[[a-f\d:]+\]):[0-9]{1,5}\/?$/i.test(address) &&
        URL.canParse(address)
      ) {
        const url = new URL(address);
        if (url.port !== '0') return { mode, location, address: address.replace(/\/$/, '') };
      }
    }
  }
  throw Error('Enter an HTTP or HTTPS proxy URL with a port and no credentials.');
}

export function readProxy(): ProxySetting {
  const proxyFile = join(yardDataRoot(), 'update-proxy.json');
  return existsSync(proxyFile) ? parseProxy(JSON.parse(readFileSync(proxyFile, 'utf8'))) : { mode: 'system' };
}

export function saveProxy(setting: ProxySetting) {
  const dataRoot = yardDataRoot();
  const proxyFile = join(dataRoot, 'update-proxy.json');
  mkdirSync(dataRoot, { recursive: true, mode: 0o700 });
  const tmp = proxyFile + '.' + randomUUID();
  try {
    writeFileSync(tmp, JSON.stringify(setting), { mode: 0o600 });
    renameSync(tmp, proxyFile);
    cache = undefined;
  } finally {
    rmSync(tmp, { force: true });
  }
}

const ALLOWED_GITHUB_HOSTS = new Set([
  'github.com',
  'release-assets.githubusercontent.com',
  'objects.githubusercontent.com',
]);

function assertAllowedRedirect(url: URL, feed: string) {
  if (url.protocol !== 'https:' || (feed === github && !ALLOWED_GITHUB_HOSTS.has(url.hostname))) {
    throw Error('Unexpected release redirect');
  }
}

function parseContentLength(headerFile: string): number | undefined {
  try {
    if (!existsSync(headerFile)) return undefined;
    const text = readFileSync(headerFile, 'utf8');
    const matches = [...text.matchAll(/^content-length:\s*(\d+)\s*$/gim)];
    const last = matches.at(-1);
    if (!last) return undefined;
    const parsed = Number(last[1]);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
  } catch {
    return undefined;
  }
}

async function requestUpdate(
  url: URL,
  proxy: ProxySetting,
  signal: AbortSignal,
  bundle: boolean,
  systemFetch: typeof fetch,
) {
  if (proxy.mode === 'system') {
    const response = await systemFetch(url, { redirect: 'manual', signal });
    const data = response.ok ? Buffer.from(await response.arrayBuffer()) : undefined;
    if (!response.ok) await response.body?.cancel();
    return { status: response.status, location: response.headers.get('location'), data };
  }
  // Keep redirects in the shared allowlist loop. Binary stdout must contain only the package.
  const windows = proxy.mode === 'manual' && proxy.location === 'windows';
  const command = windows ? 'curl.exe' : 'curl';
  const args = proxy.mode === 'manual' ? ['--proxy', proxy.address, '--noproxy', ''] : ['--noproxy', '*'];
  try {
    const { stdout, stderr } = await promisify(execFile)(
      command,
      [
        '-q',
        '--silent',
        '--globoff',
        '--proto',
        '=https',
        ...args,
        '--write-out',
        '%{stderr}YARD:%{http_code}:%{redirect_url}',
        url.href,
      ],
      { signal, encoding: 'buffer', windowsHide: true, maxBuffer: bundle ? 512 * 1024 * 1024 : 1024 * 1024 },
    );
    const match = /YARD:(\d{3}):(.*)$/.exec(stderr.toString().trim());
    if (!match) throw Error();
    const status = Number(match[1]);
    return { status, location: match[2], data: status === 200 ? stdout : undefined };
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String((error as { code?: unknown }).code) : '';
    throw Error(
      'Cannot reach the update server. Check ' + command + ' and the proxy settings.' + (code ? ' (' + code + ')' : ''),
    );
  }
}

export async function download(
  feed: string,
  name: string,
  version?: string,
  setting?: ProxySetting,
  systemFetch: typeof fetch = fetch,
) {
  if (!feed.startsWith('https://')) return readFileSync(join(resolve(feed), name));
  const proxy = setting ?? readProxy();
  const base = feed === github && version ? upstream + '/download/v' + version : feed;
  let url = new URL(name, base.replace(/\/?$/, '/'));
  // A proxied manifest check crosses up to three GitHub hosts; keep the budget per hop.
  const timeout = version ? 30 * 60 * 1000 : 30 * 1000;
  for (let i = 0; i < 5; i++) {
    const signal = AbortSignal.timeout(timeout);
    const { status, location, data } = await requestUpdate(url, proxy, signal, !!version, systemFetch);
    if (data) return data;
    if (!location || status < 300 || status >= 400) throw Error('Update server HTTP ' + status);
    url = new URL(location, url);
    assertAllowedRedirect(url, feed);
  }
  throw Error('Too many release redirects');
}

async function downloadViaCurlToFile(
  feed: string,
  urlInput: URL,
  target: string,
  proxy: Extract<ProxySetting, { mode: 'direct' | 'manual' }>,
  timeoutMs: number,
  onProgress?: (received: number, total?: number) => void,
) {
  const windows = proxy.mode === 'manual' && proxy.location === 'windows';
  const command = windows ? 'curl.exe' : 'curl';
  const proxyArgs = proxy.mode === 'manual' ? ['--proxy', proxy.address, '--noproxy', ''] : ['--noproxy', '*'];
  let url = urlInput;

  for (let hop = 0; hop < 5; hop++) {
    const part = `${target}.part.${hop}`;
    const hdr = `${target}.hdr.${hop}`;
    rmSync(part, { force: true });
    rmSync(hdr, { force: true });
    let lastReported = -1;
    try {
      const stdoutChunks: Buffer[] = [];
      let stdoutBytes = 0;
      const result = await new Promise<{ status: number; location: string }>((resolveHop, rejectHop) => {
        const child = spawn(
          command,
          [
            '-q',
            '--silent',
            '--show-error',
            '--globoff',
            '--proto',
            '=https',
            ...proxyArgs,
            '--output',
            part,
            '--dump-header',
            hdr,
            '--write-out',
            '%{stderr}YARD:%{http_code}:%{redirect_url}',
            url.href,
          ],
          { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true },
        );
        let stderrText = '';
        child.stdout.on('data', (chunk: Buffer) => {
          // Real curl with --output emits 0 bytes on stdout; capture only for legacy stdout-only shims.
          if (stdoutBytes + chunk.byteLength <= 16 * 1024 * 1024) {
            stdoutChunks.push(chunk);
            stdoutBytes += chunk.byteLength;
          }
        });
        child.stderr.on('data', chunk => {
          stderrText += chunk.toString();
        });
        const pollSize = () => {
          try {
            if (!existsSync(part)) return;
            const size = statSync(part).size;
            const total = parseContentLength(hdr);
            if (size > lastReported) {
              lastReported = size;
              onProgress?.(size, total);
            }
          } catch {}
        };
        const timer = setInterval(pollSize, 100);
        const killTimer = setTimeout(() => {
          child.kill('SIGTERM');
          rejectHop(Error('Update download timed out.'));
        }, timeoutMs);
        killTimer.unref();
        child.once('error', err => {
          clearInterval(timer);
          clearTimeout(killTimer);
          const code = 'code' in err ? String((err as { code?: unknown }).code) : '';
          rejectHop(
            Error(
              'Cannot reach the update server. Check ' +
                command +
                ' and the proxy settings.' +
                (code ? ' (' + code + ')' : ''),
            ),
          );
        });
        child.once('exit', code => {
          clearInterval(timer);
          clearTimeout(killTimer);
          pollSize();
          if (code !== 0) {
            rejectHop(
              Error(
                'Cannot reach the update server. Check ' +
                  command +
                  ' and the proxy settings.' +
                  (stderrText.trim() ? ' (' + stderrText.trim().slice(0, 160) + ')' : ''),
              ),
            );
            return;
          }
          const match = /YARD:(\d{3}):(.*)$/m.exec(stderrText.trim());
          if (!match) {
            // Compatibility with minimal curl shims that write --output without emitting YARD status.
            if (existsSync(part)) {
              resolveHop({ status: 200, location: '' });
              return;
            }
            rejectHop(Error('Cannot reach the update server. Unexpected response from ' + command + '.'));
            return;
          }
          resolveHop({ status: Number(match[1]), location: match[2].trim() });
        });
      });

      if (result.status === 200 && existsSync(part)) {
        const finalSize = statSync(part).size;
        const total = parseContentLength(hdr) ?? finalSize;
        if (finalSize > lastReported) onProgress?.(finalSize, total);
        renameSync(part, target);
        rmSync(hdr, { force: true });
        return;
      }

      if (result.status === 200 && !existsSync(part) && stdoutChunks.length > 0) {
        const fallback = Buffer.concat(stdoutChunks);
        writeFileSync(target, fallback);
        onProgress?.(fallback.byteLength, fallback.byteLength);
        rmSync(hdr, { force: true });
        return;
      }

      if (!result.location || result.status < 300 || result.status >= 400) {
        throw Error('Update server HTTP ' + result.status);
      }
      url = new URL(result.location, url);
      assertAllowedRedirect(url, feed);
    } finally {
      rmSync(part, { force: true });
      rmSync(hdr, { force: true });
    }
  }
  throw Error('Too many release redirects');
}

export async function downloadToFile(
  feed: string,
  name: string,
  target: string,
  version?: string,
  setting?: ProxySetting,
  onProgress?: (received: number, total?: number) => void,
  systemFetch: typeof fetch = fetch,
) {
  const proxy = setting ?? readProxy();
  if (!feed.startsWith('https://')) {
    const data = await download(feed, name, version, proxy, systemFetch);
    await new Promise<void>((resolveWrite, rejectWrite) => {
      const stream = createWriteStream(target);
      stream.on('error', rejectWrite).on('finish', resolveWrite).end(data);
    });
    onProgress?.(data.byteLength, data.byteLength);
    return;
  }
  const base = feed === github && version ? upstream + '/download/v' + version : feed;
  let url = new URL(name, base.replace(/\/?$/, '/'));
  const timeout = version ? 30 * 60 * 1000 : 30 * 1000;

  if (proxy.mode !== 'system') {
    await downloadViaCurlToFile(feed, url, target, proxy, timeout, onProgress);
    return;
  }

  for (let i = 0; i < 5; i++) {
    const response = await systemFetch(url, { redirect: 'manual', signal: AbortSignal.timeout(timeout) });
    if (response.ok && response.body) {
      const total = Number(response.headers.get('content-length')) || undefined;
      let received = 0;
      const output = createWriteStream(target);
      try {
        const reader = response.body.getReader();
        for (;;) {
          const next = await reader.read();
          if (next.done) break;
          const chunk = next.value;
          received += chunk.byteLength;
          if (!output.write(chunk)) await new Promise<void>(resolveDrain => output.once('drain', resolveDrain));
          onProgress?.(received, total);
        }
        await new Promise<void>((resolveEnd, rejectEnd) =>
          output.end((error?: Error) => (error ? rejectEnd(error) : resolveEnd())),
        );
      } catch (error) {
        output.destroy();
        throw error;
      }
      return;
    }
    const location = response.headers.get('location');
    if (!location || response.status < 300 || response.status >= 400) throw Error('Update server HTTP ' + response.status);
    url = new URL(location, url);
    assertAllowedRedirect(url, feed);
  }
  throw Error('Too many release redirects');
}

export interface ReleaseManifest {
  version: string;
  tag?: string;
  commit: string;
  node: string;
  platform: string;
  arch: string;
  file: string;
  sha256: string;
  notes?: string;
  protocol?: string;
  runtimes?: {
    win32Sky?: { file: string; sha256: string; relPath: string };
  };
}

export async function manifest(
  feed = source(),
  setting?: ProxySetting,
  systemFetch: typeof fetch = fetch,
  version?: string,
): Promise<ReleaseManifest> {
  const value = JSON.parse((await download(feed, 'latest.json', version, setting, systemFetch)).toString());
  if (
    typeof value.version !== 'string' ||
    !/^\d+\.\d+\.\d+$/.test(value.version) ||
    value.platform !== process.platform ||
    value.arch !== process.arch ||
    value.file !== 'yard-' + value.version + '-' + process.platform + '-' + process.arch + '.tar.gz' ||
    !/^[0-9a-f]{40,64}$/.test(value.commit) ||
    !/^[0-9a-f]{64}$/.test(value.sha256) ||
    !/^v\d+\.\d+\.\d+$/.test(value.node)
  ) {
    throw Error('Invalid release or incompatible platform');
  }
  return value;
}

export type UpdateCheckResult = {
  latest?: string;
  notes?: string;
  commit?: string;
  node?: string;
  offline?: boolean;
  url?: string;
};

let cache: { feed: string; expires: number; result: Promise<UpdateCheckResult>; settled?: UpdateCheckResult } | undefined;

export function readSavedCheck(feed = source()): UpdateCheckResult {
  try {
    const saved = JSON.parse(readFileSync(join(yardDataRoot(), 'checked.json'), 'utf8'));
    if (saved.feed === feed && typeof saved.version === 'string') {
      return {
        latest: saved.version,
        notes: typeof saved.notes === 'string' ? saved.notes : '',
        commit: typeof saved.commit === 'string' ? saved.commit : undefined,
        node: typeof saved.node === 'string' ? saved.node : undefined,
        url: feed === github ? upstream + '/tag/v' + saved.version : undefined,
        offline: true,
      };
    }
  } catch {
    /* No previous successful check. */
  }
  return { offline: true };
}

export function checkUpdates(refresh = false, systemFetch: typeof fetch = fetch): Promise<UpdateCheckResult> {
  const feed = source();
  if (cache?.feed === feed && cache.expires > Date.now() && !refresh) return cache.result;
  const result = manifest(feed, undefined, systemFetch)
    .then(({ version, notes, commit, node }) => ({
      latest: version,
      notes: typeof notes === 'string' ? notes : '',
      commit,
      node,
      url: feed === github ? upstream + '/tag/v' + version : undefined,
    }))
    .catch(() => readSavedCheck(feed));
  const entry: { feed: string; expires: number; result: Promise<UpdateCheckResult>; settled?: UpdateCheckResult } = {
    feed,
    expires: Date.now() + 15 * 60 * 1000,
    result,
  };
  cache = entry;
  void result.then(value => {
    entry.settled = value;
    // Retry a failed check soon instead of hiding an available release for the full cache window.
    if ('offline' in value && value.offline && cache?.result === result) {
      cache.expires = Date.now() + 60 * 1000;
    }
  });
  return result;
}

/**
 * Non-blocking read for default GET /api/yard/version: returns settled memory cache
 * or disk checked.json immediately and refreshes in the background when stale.
 */
export function peekCheckUpdates(systemFetch: typeof fetch = fetch): UpdateCheckResult {
  const feed = source();
  if (cache?.feed === feed && cache.settled && cache.expires > Date.now()) {
    return cache.settled;
  }
  void checkUpdates(false, systemFetch);
  if (cache?.feed === feed && cache.settled) return cache.settled;
  return readSavedCheck(feed);
}

export async function listRecentGitHubReleases(
  systemFetch: typeof fetch = fetch,
  perPage = 15,
): Promise<RemoteReleaseSummary[]> {
  const proxy = readProxy();
  const apiUrl = `https://api.github.com/repos/Krual-T/agent-yard/releases?per_page=${Math.min(100, Math.max(1, perPage))}`;
  let rawText: string;
  if (proxy.mode === 'system') {
    const response = await systemFetch(apiUrl, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'Agent-Yard-Updater' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw Error('GitHub releases HTTP ' + response.status);
    rawText = await response.text();
  } else {
    const windows = proxy.mode === 'manual' && proxy.location === 'windows';
    const command = windows ? 'curl.exe' : 'curl';
    const proxyArgs = proxy.mode === 'manual' ? ['--proxy', proxy.address, '--noproxy', ''] : ['--noproxy', '*'];
    const { stdout } = await promisify(execFile)(
      command,
      [
        '-q',
        '--silent',
        '--show-error',
        '--globoff',
        '--proto',
        '=https',
        '-H',
        'Accept: application/vnd.github+json',
        '-H',
        'User-Agent: Agent-Yard-Updater',
        ...proxyArgs,
        apiUrl,
      ],
      { timeout: 15_000, encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 },
    );
    rawText = stdout;
  }
  const values = JSON.parse(rawText) as Array<{
    tag_name?: string;
    draft?: boolean;
    prerelease?: boolean;
    published_at?: string;
    html_url?: string;
    target_commitish?: string;
  }>;
  if (!Array.isArray(values)) return [];
  return values
    .filter(v => !v.draft && !v.prerelease && /^v\d+\.\d+\.\d+$/.test(v.tag_name || ''))
    .map(v => ({
      version: v.tag_name!.slice(1),
      commit: typeof v.target_commitish === 'string' && /^[0-9a-f]{40}$/i.test(v.target_commitish) ? v.target_commitish : undefined,
      publishedAt: v.published_at,
      htmlUrl: v.html_url,
    }));
}

export async function verifyReleasePreflight(
  targetDir: string,
  nodeExecutable = process.execPath,
  timeoutMs = 15_000,
): Promise<{ ok: true; protocol: string; version: string }> {
  const bundled = join(targetDir, '.local', 'host-server.mjs');
  const sourceEntry = join(targetDir, 'packages/host-server/src/server.ts');
  const entry = existsSync(bundled) ? bundled : existsSync(sourceEntry) ? sourceEntry : undefined;
  if (!entry) throw Error('Missing server entry in release directory: ' + targetDir);
  const { stdout } = await promisify(execFile)(nodeExecutable, [entry, '--check'], {
    cwd: targetDir,
    timeout: timeoutMs,
    encoding: 'utf8',
    env: { ...process.env, YARD_PROJECT_ROOT: targetDir, YARD_NO_SUPERVISOR: '1', YARD_WORKER: '0' },
  });
  const line = stdout.trim().split('\n').at(-1) || '';
  const parsed = JSON.parse(line) as { ok?: boolean; protocol?: string; version?: string };
  if (parsed.ok !== true || typeof parsed.protocol !== 'string' || typeof parsed.version !== 'string') {
    throw Error('Invalid preflight output from release.');
  }
  return { ok: true, protocol: parsed.protocol, version: parsed.version };
}
