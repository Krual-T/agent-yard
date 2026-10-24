import { constants } from 'node:fs';
import { open, readlink, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, sep } from 'node:path';

export const BITMAP_LIMIT = 10 * 1024 * 1024;
const imageTypes = new Map([
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'], ['.webp', 'image/webp'],
]);

export function localPath(value) {
  return typeof value === 'string' && isAbsolute(value) && !value.includes('\0');
}

export function inside(root, target) {
  const path = relative(root, target);
  return path === '' || path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

export function bitmapMime(path) {
  return localPath(path) ? imageTypes.get(extname(path).toLowerCase()) : undefined;
}

function resourceError(resourceCode) {
  return Object.assign(new Error('本地资源无法安全读取。'), { resourceCode });
}

function validImage(buffer, mime) {
  const signature = buffer.subarray(0, 12).toString('hex');
  return {
    'image/png': signature.startsWith('89504e470d0a1a0a'),
    'image/jpeg': signature.startsWith('ffd8ff'),
    'image/gif': signature.startsWith('474946383761') || signature.startsWith('474946383961'),
    'image/webp': signature.startsWith('52494646') && signature.slice(16, 24) === '57454250',
  }[mime] === true;
}

// Callers authorize and canonicalize their own resource roots before entering.
// Do not resolve the path again: a parent replaced after authorization must fail.
export async function readLocalResource({ canonical, limit, mime }) {
  let handle;
  try {
    if (process.platform !== 'linux' || !constants.O_NOFOLLOW || !constants.O_NONBLOCK) {
      throw resourceError('verification-unavailable');
    }
    const expected = await stat(canonical);
    if (!expected.isFile()) throw resourceError('unsupported');
    handle = await open(canonical, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const info = await handle.stat();
    if (!info.isFile()) throw resourceError('unsupported');
    if (info.dev !== expected.dev || info.ino !== expected.ino) throw resourceError('stale');
    let actual;
    try { actual = await readlink(`/proc/self/fd/${handle.fd}`); }
    catch { throw resourceError('verification-unavailable'); }
    if (actual !== canonical) throw resourceError('stale');
    if (info.size > limit) throw resourceError('too-large');
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > limit) throw resourceError('too-large');
    const content = buffer.subarray(0, length);
    if (mime !== undefined && !validImage(content, mime)) throw resourceError('invalid-image');
    return content;
  } finally { await handle?.close(); }
}
