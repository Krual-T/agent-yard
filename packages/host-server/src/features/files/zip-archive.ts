import { constants } from 'node:fs';
import { lstat, open, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { crc32, deflateRawSync } from 'node:zlib';

export const DEFAULT_ARCHIVE_EXCLUDES = new Set(['.git', 'node_modules', '.venv', '__pycache__', '.DS_Store']);
export const DIRECTORY_ARCHIVE_MAX_FILES = 2000;
export const DIRECTORY_ARCHIVE_MAX_BYTES = 100 * 1024 * 1024;
export class DirectoryArchiveLimitError extends Error {
  readonly code: 'TOO_MANY_FILES' | 'TOO_LARGE';
  constructor(code: DirectoryArchiveLimitError['code']) {
    super('目录超出打包大小限制（最多 2000 个文件或 100 MiB，已默认跳过 .git/node_modules/.venv）。');
    this.code = code;
  }
}
export interface ZipArchiveEntry { name: string; data: Buffer; directory?: boolean }
interface ArchiveOptions { maxFiles?: number; maxBytes?: number; signal?: AbortSignal }

function budget({ maxFiles = DIRECTORY_ARCHIVE_MAX_FILES, maxBytes = DIRECTORY_ARCHIVE_MAX_BYTES }: ArchiveOptions) {
  let files = 0, bytes = 0, entries = 0;
  return (size: number, directory: boolean) => {
    // Reserve the ZIP64 sentinel even for archives full of empty folders.
    if (++entries >= 0xffff || (!directory && ++files > maxFiles)) throw new DirectoryArchiveLimitError('TOO_MANY_FILES');
    if ((bytes += size) > maxBytes) throw new DirectoryArchiveLimitError('TOO_LARGE');
  };
}

function relativeName(raw: string) {
  const path = raw.replaceAll('\\', '/');
  const parts = path.split('/').filter(part => part && part !== '.');
  if (path.startsWith('/') || path.includes('\0') || parts.includes('..') || /^[a-z]:/i.test(parts[0] ?? '')) return '';
  return parts.some(part => DEFAULT_ARCHIVE_EXCLUDES.has(part)) ? '' : parts.join('/');
}

export function createZipBuffer(entries: readonly ZipArchiveEntry[]): Buffer {
  const body: Buffer[] = [], central: Buffer[] = [];
  let offset = 0, centralSize = 0;
  const count = budget({});
  for (const entry of entries) {
    const path = relativeName(entry.name);
    if (!path) continue;
    const directory = entry.directory || entry.name.endsWith('/');
    const name = Buffer.from(path + (directory ? '/' : ''));
    if (name.length > 0xffff) throw new Error('压缩路径过长');
    const data = directory ? Buffer.alloc(0) : entry.data;
    count(data.length, directory);
    const compressed = data.length ? deflateRawSync(data) : data;
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(0x0800, 6); // UTF-8
    header.writeUInt16LE(data.length ? 8 : 0, 8);
    header.writeUInt16LE(0x21, 12); // DOS epoch 1980-01-01
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    body.push(header, name, compressed);
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50);
    record.writeUInt16LE(20, 4);
    header.copy(record, 6, 4);
    record.writeUInt32LE(directory ? 0x10 : 0, 38);
    record.writeUInt32LE(offset, 42);
    central.push(record, name);
    centralSize += record.length + name.length;
    offset += header.length + name.length + compressed.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(central.length / 2, 8);
  end.writeUInt16LE(central.length / 2, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...body, ...central, end]);
}

// PAX lengths include the decimal prefix and count bytes, not Unicode characters.
function paxPath(data: Buffer) {
  let path: string | undefined;
  for (let at = 0; at < data.length;) {
    const space = data.indexOf(32, at);
    const length = Number(data.toString('ascii', at, space));
    if (space < at || !Number.isSafeInteger(length) || at + length <= space || at + length > data.length) throw new Error('无效 PAX 记录');
    const field = data.toString('utf8', space + 1, at + length - 1);
    if (field.startsWith('path=')) path = field.slice(5);
    at += length;
  }
  return path;
}

export function parsePosixTar(buffer: Buffer, options: ArchiveOptions = {}): ZipArchiveEntry[] {
  const entries: ZipArchiveEntry[] = [], count = budget(options);
  let nextPath: string | undefined;
  for (let at = 0; at < buffer.length;) {
    options.signal?.throwIfAborted();
    const header = buffer.subarray(at, at + 512);
    if (header.length !== 512) throw new Error('不完整的 TAR 头');
    if (header.every(byte => !byte)) break;
    const field = (start: number, length: number) => header.toString('utf8', start, start + length).split('\0')[0]!;
    const type = field(156, 1), size = Number.parseInt(field(124, 12).trim() || '0', 8);
    if (!Number.isSafeInteger(size) || size < 0) throw new Error('无效 TAR 长度');
    at += 512;
    const data = buffer.subarray(at, at + size);
    if (data.length !== size) throw new Error('不完整的 TAR 数据');
    at += Math.ceil(size / 512) * 512;
    if (type === 'x') { nextPath = paxPath(data) ?? nextPath; continue; }
    if (type === 'L') { nextPath = data.toString().split('\0')[0]; continue; }
    if (type === 'g' || type === 'K') continue;
    const prefix = field(257, 6) === 'ustar ' ? '' : field(345, 155);
    const path = relativeName(nextPath ?? (prefix ? prefix + '/' : '') + field(0, 100));
    nextPath = undefined;
    if (!path || !['', '0', '5'].includes(type)) continue;
    const directory = type === '5';
    count(size, directory);
    entries.push({ name: path + (directory ? '/' : ''), data, directory });
  }
  return entries;
}

export async function buildLocalDirectoryZip(dirPath: string, options: ArchiveOptions = {}) {
  const entries: ZipArchiveEntry[] = [], count = budget(options);
  const { signal } = options;
  let fileCount = 0;
  async function visit(path: string, prefix: string) {
    signal?.throwIfAborted();
    const folder = await open(path, constants.O_DIRECTORY | constants.O_NOFOLLOW);
    try {
      // Pin the parent on Linux so a concurrent rename cannot redirect child opens.
      const base = process.platform === 'linux' ? `/proc/self/fd/${folder.fd}` : path;
      for (const item of await readdir(base, { withFileTypes: true })) {
        signal?.throwIfAborted();
        if (item.isSymbolicLink() || relativeName(item.name) !== item.name) continue;
        const child = join(base, item.name), name = prefix + item.name;
        const info = await lstat(child);
        if (info.isDirectory()) {
          count(0, true);
          entries.push({ name: name + '/', directory: true, data: Buffer.alloc(0) });
          await visit(child, name + '/');
        } else if (info.isFile()) {
          count(info.size, false);
          signal?.throwIfAborted();
          const file = await open(child, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
          try {
            if (!(await file.stat()).isFile()) continue;
            const data = Buffer.alloc(info.size);
            for (let at = 0; at < data.length;) {
              signal?.throwIfAborted();
              const { bytesRead } = await file.read(data, at, Math.min(data.length - at, 1024 * 1024));
              if (!bytesRead) throw new Error('打包期间文件已变化');
              at += bytesRead;
            }
            if ((await file.stat()).size !== data.length) throw new Error('打包期间文件已变化');
            entries.push({ name, data });
            fileCount++;
          } finally { await file.close(); }
        }
      }
    } finally { await folder.close(); }
  }
  await visit(dirPath.replace(/\/+$/, '') || '/', '');
  signal?.throwIfAborted();
  return { buffer: createZipBuffer(entries), fileCount };
}
