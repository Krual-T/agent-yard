import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, open, readdir, realpath, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { SshHost } from './ssh.ts';
import type { ObjectValue } from './protocol.ts';
import { previewLimit } from './file-limits.ts';

const downloadLimit = 64 * 1024 * 1024;
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
interface Metadata { isFile: boolean; isDirectory: boolean; sizeBytes: number; mtimeMs: number; createdAtMs: number | null }
export type RemoteFileCommand = (host: SshHost, command: string, maxBytes: number, signal: AbortSignal) => Promise<Buffer>;

// Non-interactive SSH uses the same registered profile as the daemon transport.
// Frame stdout so login banners cannot become part of a downloaded binary.
export const remoteFileCommand: RemoteFileCommand = (host, command, maxBytes, signal) => new Promise((done, reject) => {
  const marker = 'AW_FILE_' + randomBytes(16).toString('hex') + '\0';
  const args = ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=8'];
  if (!host.sshAlias && host.identity) args.push('-i', host.identity);
  if (!host.sshAlias && host.sshPort) args.push('-p', String(host.sshPort));
  args.push('--', host.sshAlias || host.sshHost, 'exec /bin/sh -c ' + quote(`LC_ALL=C; export LC_ALL; printf '%s\\0' ${quote(marker.slice(0, -1))}; ${command}`));
  execFile('ssh', args, { encoding: 'buffer', maxBuffer: maxBytes + 256 * 1024, timeout: 30_000, signal }, (error, stdout, stderr) => {
    if (error) { reject(new Error('SSH 文件操作失败：' + (stderr.toString().trim().slice(-1000) || error.message))); return; }
    const at = stdout.indexOf(marker);
    if (at < 0) { reject(new Error('SSH 文件响应缺少边界')); return; }
    const bytes = stdout.subarray(at + Buffer.byteLength(marker));
    if (bytes.length > maxBytes) { reject(new Error('文件响应超出大小限制')); return; }
    done(bytes);
  });
});

export function contentKind(bytes: Uint8Array, partial = false): 'text' | 'binary' | 'image' | 'pdf' {
  const mime = mediaType('', Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  if (mime.startsWith('image/')) return 'image';
  if (mime === 'application/pdf') return 'pdf';
  if (bytes.some(byte => byte === 0 || byte < 32 && ![9, 10, 12, 13].includes(byte))) return 'binary';
  try { new TextDecoder('utf-8', { fatal: true }).decode(bytes, { stream: partial }); return 'text'; }
  catch { return 'binary'; }
}

function mediaType(path: string, bytes: Buffer) {
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'image/png';
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return 'image/jpeg';
  if (/^GIF8[79]a/.test(bytes.subarray(0, 6).toString())) return 'image/gif';
  if (bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP') return 'image/webp';
  if (bytes.subarray(0, 2).toString() === 'BM') return 'image/bmp';
  if (bytes.subarray(0, 4).equals(Buffer.from([73, 73, 42, 0])) || bytes.subarray(0, 4).equals(Buffer.from([77, 77, 0, 42]))) return 'image/tiff';
  if (bytes.subarray(0, 4).equals(Buffer.from([0, 0, 1, 0]))) return 'image/x-icon';
  if (bytes.subarray(4, 8).toString() === 'ftyp' && ['avif', 'avis'].includes(bytes.subarray(8, 12).toString())) return 'image/avif';
  if (bytes.subarray(0, 5).toString() === '%PDF-') return 'application/pdf';
  const text = bytes.subarray(0, 512).toString('utf8').trimStart().toLowerCase();
  if (text.startsWith('<svg') || text.startsWith('<?xml') && text.includes('<svg')) return 'image/svg+xml';
  const types: Record<string, string> = { '.svg': 'image/svg+xml', '.avif': 'image/avif', '.ico': 'image/x-icon', '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.mp4': 'video/mp4', '.txt': 'text/plain', '.md': 'text/markdown', '.json': 'application/json' };
  return types[extname(path).toLowerCase()] || 'application/octet-stream';
}

function within(root: string, path: string) { const relative = posix.relative(root, path); return relative !== '..' && !relative.startsWith('../') && !posix.isAbsolute(relative); }
function limit(value: unknown, fallback: number) {
  if (value == null) return fallback;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('无效的文件大小限制');
  return Math.min(value, fallback);
}
function filename(value: unknown) {
  if (typeof value !== 'string' || !value || value === '.' || value === '..' || /[\0\r\n/\\]/.test(value)) throw new Error('无效的文件名');
  return value;
}

export const fileEndpoints = new Set(['workspace-directory-entries', 'remote-workspace-directory-entries', 'read-file', 'read-file-metadata', 'read-file-binary', 'paths-exist', 'workspace-files']);

export function createFiles(options: { dataDir: string; workspace: string; hosts: Map<string, SshHost>; remoteCommand?: RemoteFileCommand }) {
  const controllers = new Set<AbortController>();
  const uploads = new Map<string, string>();
  const attachmentDirectories = new Map<string, Set<string>>();
  function host(value: unknown) {
    const hostId = value == null ? 'local' : value;
    if (typeof hostId !== 'string' || hostId !== 'local' && !options.hosts.has(hostId)) throw new Error('未登记的执行主机：' + String(hostId));
    return hostId;
  }
  function path(value: unknown, hostId: string) {
    if (typeof value !== 'string' || !value || value.includes('\0')) throw new Error('需要文件路径');
    if (value.startsWith('file:')) value = fileURLToPath(value);
    if (typeof value !== 'string' || /^[a-z][a-z0-9+.-]*:/i.test(value)) throw new Error('需要本机或 SSH 文件路径');
    if (hostId === 'local') return resolve(options.workspace, value);
    if (!posix.isAbsolute(value)) throw new Error('SSH 文件需要远端绝对路径');
    return posix.normalize(value);
  }
  async function remote(hostId: string, command: string, maxBytes = 1024 * 1024) {
    const controller = new AbortController(); controllers.add(controller);
    try { return await (options.remoteCommand ?? remoteFileCommand)(options.hosts.get(hostId)!, command, maxBytes, controller.signal); }
    finally { controllers.delete(controller); }
  }
  async function metadata(hostId: string, target: string): Promise<Metadata> {
    if (hostId === 'local') {
      const info = await stat(target);
      return { isFile: info.isFile(), isDirectory: info.isDirectory(), sizeBytes: info.size, mtimeMs: info.mtimeMs, createdAtMs: info.birthtimeMs > 0 ? info.birthtimeMs : null };
    }
    const fields = (await remote(hostId, `stat -L --printf='%s\\0%y\\0%w\\0%F\\0' -- ${quote(target)}`)).toString().split('\0');
    const sizeBytes = Number(fields[0]), mtimeMs = Date.parse(fields[1]!);
    if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 0 || !Number.isFinite(mtimeMs)) throw new Error('无效的 SSH 文件信息');
    return { isFile: fields[3] === 'regular file' || fields[3] === 'regular empty file', isDirectory: fields[3] === 'directory', sizeBytes, mtimeMs,
      createdAtMs: Number.isFinite(Date.parse(fields[2]!)) ? Date.parse(fields[2]!) : null };
  }
  async function canonical(hostId: string, target: string) {
    return hostId === 'local' ? realpath(target) : (await remote(hostId, `realpath -ze -- ${quote(target)}`)).toString().replace(/\0$/, '');
  }
  async function prefix(hostId: string, target: string, length: number) {
    if (hostId === 'local') {
      const file = await open(target, 'r');
      try {
        if (!(await file.stat()).isFile()) throw new Error('路径不是普通文件');
        const buffer = Buffer.alloc(length);
        let offset = 0;
        while (offset < buffer.length) { const read = await file.read(buffer, offset, buffer.length - offset, null); if (!read.bytesRead) break; offset += read.bytesRead; }
        return buffer.subarray(0, offset);
      } finally { await file.close(); }
    }
    return remote(hostId, `head -c ${length} -- ${quote(target)}`, length);
  }
  async function bytes(hostId: string, target: string, maxBytes: number) {
    const info = await metadata(hostId, target);
    if (!info.isFile) throw new Error('路径不是普通文件');
    if (info.sizeBytes > maxBytes) throw new Error('文件超出大小限制');
    const result = await prefix(hostId, target, Math.min(maxBytes + 1, info.sizeBytes + 1));
    if (result.length > maxBytes || result.length > info.sizeBytes) throw new Error('文件读取期间变大，请重新打开');
    return result;
  }
  async function directory(params: ObjectValue, hostId: string, unbounded = false) {
    const root = path(unbounded ? params.directoryPath : params.workspaceRoot, hostId);
    if (!(await metadata(hostId, root)).isDirectory) throw new Error('workspaceRoot 必须是目录');
    const relative = unbounded ? '' : typeof params.directoryPath === 'string' ? params.directoryPath : '';
    const target = posix.resolve(root, relative || '.');
    if (!within(root, target)) throw new Error('directoryPath 必须位于 workspaceRoot 内');
    const [realRoot, realTarget] = await Promise.all([canonical(hostId, root), canonical(hostId, target)]);
    if (!within(realRoot, realTarget)) throw new Error('directoryPath 必须位于 workspaceRoot 内');
    if (!(await metadata(hostId, target)).isDirectory) throw new Error('directoryPath 必须是目录');
    const dir = posix.relative(root, target);
    let entries: { name: string; path: string; type: 'directory' | 'file'; isSymlink: boolean }[];
    if (hostId === 'local') {
      entries = (await Promise.all((await readdir(target, { withFileTypes: true })).map(async entry => {
        const entryPath = join(target, entry.name), symlink = entry.isSymbolicLink();
        let isDirectory = entry.isDirectory();
        if (symlink) {
          try { isDirectory = (await stat(entryPath)).isDirectory(); if (isDirectory && !within(realRoot, await realpath(entryPath))) return null; }
          catch { return null; }
        }
        return { name: entry.name, path: posix.join(dir, entry.name), type: isDirectory ? 'directory' as const : 'file' as const, isSymlink: symlink };
      }))).filter(entry => entry != null);
    } else {
      const fields = (await remote(hostId, `find -H ${quote(target)} -mindepth 1 -maxdepth 1 -printf '%f\\0%y\\0%Y\\0'`, 4 * 1024 * 1024)).toString().split('\0');
      entries = [];
      for (let i = 0; i + 2 < fields.length; i += 3) {
        const name = fields[i]!, type = fields[i + 1], destination = fields[i + 2];
        if (type === 'l' && destination === 'd') continue; // Same remote symlink-directory boundary as the desktop.
        entries.push({ name, path: posix.join(dir, name), type: type === 'd' ? 'directory' : 'file', isSymlink: type === 'l' });
      }
    }
    entries = entries.filter(entry => (params.includeHidden === true || unbounded || !entry.name.startsWith('.')) && (!params.directoriesOnly || entry.type === 'directory'))
      .sort((a, b) => a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'directory' ? -1 : 1);
    return unbounded ? { directoryPath: target, parentPath: dirname(target) === target ? null : dirname(target), entries: entries.map(entry => ({ ...entry, path: posix.join(root, entry.path) })) }
      : { workspaceRoot: root, directoryPath: dir, parentPath: dir ? posix.dirname(dir).replace(/^\.$/, '') : null, entries };
  }
  async function fetchFile(endpoint: string, params: ObjectValue): Promise<unknown> {
    const hostId = host(params.hostId);
    if (endpoint === 'workspace-directory-entries') return directory(params, hostId);
    if (endpoint === 'remote-workspace-directory-entries') {
      const directoryPath = params.directoryPath || (hostId === 'local' ? options.workspace : (await remote(hostId, 'printf %s "$HOME"')).toString());
      return directory({ ...params, directoryPath }, hostId, true);
    }
    if (endpoint === 'paths-exist') return { existingPaths: (await Promise.all((Array.isArray(params.paths) ? params.paths : []).map(async value => {
      const target = path(value, hostId);
      try { await metadata(hostId, target); return value; } catch { return null; }
    }))).filter(value => value != null) };
    const target = path(params.path, hostId);
    if (endpoint === 'workspace-files') {
      if (params.operation === 'getMetadata') {
        const info = await metadata(hostId, target);
        return info.isDirectory || info.isFile ? { kind: info.isDirectory ? 'directory' : 'file', ...params.includeCanonicalPath ? { canonicalPath: await canonical(hostId, target) } : {} } : null;
      }
      if (params.operation !== 'read') throw new Error('Web 文件服务只支持读取和下载');
      const data = await bytes(hostId, target, limit(params.maxBytes, previewLimit));
      if (params.representation === 'text' || params.representation === 'auto' && contentKind(data.subarray(0, 4096), data.length > 4096) === 'text') return { text: data.toString('utf8') };
      return { blob: data.toString('base64') };
    }
    if (endpoint === 'read-file-metadata') {
      const info = await metadata(hostId, target);
      const sample = params.contentSampleByteLimit == null ? 0 : limit(params.contentSampleByteLimit, 65536);
      const canSample = info.isFile && sample > 0 && info.sizeBytes <= limit(params.contentSampleMaxFileBytes, previewLimit);
      const kind = canSample ? contentKind(await prefix(hostId, target, Math.min(sample, info.sizeBytes)), info.sizeBytes > sample) : undefined;
      return { ...info, ...kind ? { contentKind: kind } : {} };
    }
    const maxBytes = limit(params.maxBytes, previewLimit);
    if (endpoint === 'read-file-binary' && (await metadata(hostId, target)).sizeBytes > maxBytes) return { contentsBase64: null };
    const data = await bytes(hostId, target, maxBytes);
    return endpoint === 'read-file' ? { contents: data.toString('utf8') } : { contentsBase64: data.toString('base64'), mimeType: mediaType(target, data) };
  }

  async function http(request: IncomingMessage, response: ServerResponse, url: URL) {
    if (url.pathname === '/api/files/download' && ['GET', 'HEAD'].includes(request.method || '')) {
      const hostId = host(url.searchParams.get('hostId')), target = path(url.searchParams.get('path'), hostId);
      const name = filename(url.searchParams.get('name') || basename(target));
      const data = await bytes(hostId, target, downloadLimit);
      response.writeHead(200, { 'Content-Type': mediaType(target, data), 'Content-Length': data.length,
        'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(name).replaceAll("'", '%27') });
      response.end(request.method === 'HEAD' ? undefined : data); return true;
    }
    if (url.pathname === '/api/files/uploads' && request.method === 'POST') {
      await mkdir(join(options.dataDir, 'uploads'), { recursive: true, mode: 0o700 });
      const directory = await mkdtemp(join(options.dataDir, 'uploads', 'pick-'));
      const uploadId = randomBytes(18).toString('hex'); uploads.set(uploadId, directory);
      response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ uploadId, directory })); return true;
    }
    if (url.pathname === '/api/files/upload' && request.method === 'POST') {
      const root = uploads.get(url.searchParams.get('uploadId') || '');
      if (!root) throw new Error('未知上传目录');
      const relative = url.searchParams.get('name') || '';
      if (!relative || relative.split('/').some(part => filename(part) !== part)) throw new Error('无效上传路径');
      const target = join(root, relative);
      let size = 0; const chunks: Buffer[] = [];
      for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > previewLimit) { request.resume(); throw new Error('单个上传文件超过10 MiB'); }
        chunks.push(chunk);
      }
      await mkdir(dirname(target), { recursive: true, mode: 0o700 });
      await writeFile(target, Buffer.concat(chunks), { flag: 'wx', mode: 0o600 });
      response.writeHead(200, { 'Content-Type': 'application/json' }); response.end(JSON.stringify({ label: basename(target), path: target, fsPath: target })); return true;
    }
    return false;
  }
  // The original SSH composer copies picked local files using two daemon RPCs.
  // Permit only fresh UUID attachment directories and their first file writes;
  // this does not expose arbitrary filesystem mutation to the renderer.
  async function attachmentRequest(method: string, params: ObjectValue, hostId: string, codexHome: string,
    request: (method: string, params: ObjectValue) => Promise<unknown>) {
    host(hostId);
    if (hostId === 'local') throw new Error('附件传输仅用于已登记 SSH 主机');
    const target = path(params.path, hostId), key = hostId + ':' + target;
    if (method === 'fs/createDirectory') {
      if (dirname(target) !== posix.join(codexHome, 'attachments') || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(basename(target))) throw new Error('只允许创建新的附件传输目录');
      if (attachmentDirectories.has(key)) throw new Error('附件目录已经存在');
      await remote(hostId, `mkdir -p -- ${quote(dirname(target))} && mkdir -m 700 -- ${quote(target)}`);
      attachmentDirectories.set(key, new Set());
      return {};
    }
    const directory = attachmentDirectories.get(hostId + ':' + dirname(target));
    if (method !== 'fs/writeFile' || !directory || directory.has(target)) throw new Error('只允许写入本次新建附件目录中的新文件');
    filename(basename(target));
    const data = params.dataBase64;
    if (typeof data !== 'string' || data.length > Math.ceil(previewLimit / 3) * 4 || data.length % 4 !== 0) throw new Error('无效或过大的附件内容');
    const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
    if (/[^A-Za-z0-9+/]/.test(data.slice(0, data.length - padding))) throw new Error('无效的附件内容');
    if (Buffer.byteLength(data, 'base64') > previewLimit) throw new Error('附件超过10 MiB');
    directory.add(target); // A lost reply must never automatically overwrite it.
    return request('fs/writeFile', { path: target, dataBase64: data });
  }
  return { fetch: fetchFile, http, attachmentRequest, close() { for (const controller of controllers) controller.abort(); uploads.clear(); attachmentDirectories.clear(); } };
}
