import { createHash } from 'node:crypto';
import { mkdir, open, readFile, readdir, unlink } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { create } from 'fontkit';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { extractFontArchive, isZipBuffer, singleFontLimit } from './font-archive.ts';

import type { FontFaceDescriptor, FontWeightValue } from '@agent-yard/protocol';
export type { FontFaceDescriptor, FontWeightValue, FontFormat } from '@agent-yard/protocol';

type Entry = { face: FontFaceDescriptor; path: string };
const archiveLimit = 256 * 1024 * 1024;
const cacheLimit = 64 * 1024 * 1024;
const brotliAsync = promisify(brotliCompress), gzipAsync = promisify(gzip);
const collectionMessage = 'Font collections (.ttc/.otc) are not supported; upload a .zip family or .ttf/.otf/.woff/.woff2 files.';
class UnsupportedCollectionError extends Error {}
const clamp = (value: number) => Math.min(1000, Math.max(1, Math.round(value)));

function describeFont(bytes: Buffer, builtin: boolean): FontFaceDescriptor {
  const signature = bytes.toString('latin1', 0, 4);
  if (signature === 'ttcf') throw new UnsupportedCollectionError(collectionMessage);
  const format = signature === 'wOF2' ? 'woff2' : signature === 'wOFF' ? 'woff' :
    signature === 'OTTO' ? 'otf' : signature === 'true' || bytes.readUInt32BE(0) === 65536 ? 'ttf' : null;
  if (!format || bytes.length > singleFontLimit) throw Error('Unsupported font');
  const font = create(bytes);
  if (!('familyName' in font) || !font.numGlyphs) throw Error('Expected a single font');
  const tables = font as unknown as {
    name?: { records?: { preferredFamily?: Record<string, string> } }; post?: { isFixedPitch: number };
  };
  const names = Object.entries(tables.name?.records?.preferredFamily ?? {})
    .filter(([, value]) => typeof value === 'string' && value.trim());
  const family = (names.find(([key]) => /^en(?:-|$)/i.test(key))?.[1] ?? names[0]?.[1] ?? font.familyName).trim();
  if (!/^[\p{L}\p{M}\p{N} ._+-]{1,120}$/u.test(family)) throw Error('Invalid family');
  const axis = font.variationAxes?.wght;
  const weight: FontWeightValue = axis && axis.min < axis.max ? `${clamp(axis.min)} ${clamp(axis.max)}` :
    clamp(font['OS/2']?.usWeightClass || 400);
  const italic = font.italicAngle || /\b(?:italic|oblique)\b/i.test(font.subfamilyName);
  return { id: createHash('sha256').update(bytes).digest('hex'), family, weight, mono: Boolean(tables.post?.isFixedPitch),
    style: italic ? 'italic' : 'normal', format, builtin };
}

function encodingFor(header = '') {
  const accepted = new Map<string, boolean>();
  for (const part of header.toLowerCase().split(',')) {
    const [name, ...params] = part.split(';');
    const q = Number(params.find(p => /^\s*q\s*=/.test(p))?.split('=')[1] ?? 1);
    accepted.set(name.trim(), q > 0 && q <= 1);
  }
  return (['br', 'gzip'] as const).find(name => accepted.get(name) ?? accepted.get('*'));
}

const styleKey = (face: FontFaceDescriptor) => `${face.family}:${face.weight}:${face.style}`;
export function fontLibrary(bundled: string, uploads: string) {
  const files = new Map<string, Entry>();
  const cache = new Map<string, Buffer>();
  let cachedBytes = 0;
  function evict(key: string) {
    cachedBytes -= cache.get(key)?.length ?? 0;
    cache.delete(key);
  }
  async function binary(item: Entry, encoding?: 'br' | 'gzip') {
    if (!encoding) return readFile(item.path);
    const key = item.face.id + encoding;
    const hit = cache.get(key);
    if (hit) return hit;
    const bytes = await readFile(item.path);
    const result = encoding === 'br' ? await brotliAsync(bytes, { params: { [constants.BROTLI_PARAM_QUALITY]: 3 } }) :
      await gzipAsync(bytes, { level: 6 });
    if (files.get(item.face.id) === item && !cache.has(key) && result.length <= cacheLimit) {
      while (cachedBytes + result.length > cacheLimit) evict(cache.keys().next().value!);
      cache.set(key, result);
      cachedBytes += result.length;
    }
    return result;
  }
  async function scan(root: string, builtin: boolean) {
    const entries = await readdir(root, { recursive: builtin, withFileTypes: true }).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    for (const entry of entries) {
      if (!entry.isFile() || !/\.(woff2?|[ot]tf)$/i.test(entry.name)) continue;
      const path = join(entry.parentPath, entry.name);
      try {
        const face = describeFont(await readFile(path), builtin);
        if (!files.has(face.id)) files.set(face.id, { path, face });
      } catch { console.warn('Skipping invalid font:', entry.name); }
    }
  }
  let ready: Promise<void> | undefined;
  const init = () => ready ??= scan(bundled, true).then(() => scan(uploads, false));
  async function list() {
    await init();
    return Array.from(files.values(), entry => entry.face);
  }
  // Serialize only mutations so simultaneous uploads cannot both pass the style check.
  let queue = Promise.resolve();
  function mutate(action: () => Promise<void>) {
    const result = queue.then(action);
    queue = result.catch(() => {});
    return result;
  }
  async function install(body: Buffer, batch: boolean, response: ServerResponse) {
    const zip = isZipBuffer(body);
    let archive;
    try { archive = zip ? extractFontArchive(body) : { entries: [{ bytes: body }], sawCollection: false }; }
    catch (error) { response.writeHead(400).end((error as Error).message); return; }
    let valid = false;
    const styles = new Set(Array.from(files.values(), entry => styleKey(entry.face)));
    const pending: (Entry & { bytes: Buffer })[] = [];
    for (const { bytes } of archive.entries) {
      let face;
      try { face = describeFont(bytes, false); }
      catch (error) {
        if (error instanceof UnsupportedCollectionError) archive.sawCollection = true;
        continue;
      }
      valid = true;
      const key = styleKey(face);
      if (styles.has(key)) {
        if (zip || batch) continue;
        response.writeHead(409).end('This font style is already installed.'); return;
      }
      styles.add(key);
      pending.push({ face, path: join(uploads, face.id + '.' + face.format), bytes });
    }
    if (!valid) {
      response.writeHead(400).end(archive.sawCollection ? collectionMessage : zip ?
        'No valid TTF, OTF, WOFF or WOFF2 fonts found in archive.' : 'Choose a valid TTF, OTF, WOFF, WOFF2 font or ZIP archive.');
      return;
    }
    if (!pending.length) return;
    await mkdir(uploads, { recursive: true, mode: 0o700 });
    const created: string[] = [];
    try {
      for (const { path, bytes } of pending) {
        let handle;
        try { handle = await open(path, 'wx', 0o600); }
        catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'EEXIST' && (await readFile(path)).equals(bytes)) continue;
          throw error;
        }
        created.push(path);
        try { await handle.writeFile(bytes); }
        finally { await handle.close(); }
      }
    } catch (error) {
      await Promise.allSettled(created.map(path => unlink(path)));
      throw error;
    }
    for (const { face, path } of pending) files.set(face.id, { face, path });
  }
  async function handler(request: IncomingMessage, response: ServerResponse, pathOrUrl: string) {
    await init();
    const { pathname, searchParams } = new URL(request.url ?? pathOrUrl, 'http://local');
    response.setHeader('Cache-Control', 'no-store');
    const root = pathname === '/api/fonts';
    const id = pathname.slice('/api/fonts/'.length);
    const item = files.get(id);
    if (root && request.method === 'POST') {
      const parts: Buffer[] = [];
      let length = 0, zip: boolean | undefined;
      for await (const chunk of request) {
        length += chunk.length;
        parts.push(chunk);
        if (zip === undefined && length >= 4) zip = isZipBuffer(Buffer.concat(parts, 4));
        if (length > (zip ? archiveLimit : singleFontLimit)) {
          response.writeHead(413).end(zip ? 'Maximum archive size is 256 MiB' : 'Maximum size is 32 MiB'); return;
        }
      }
      await mutate(() => install(Buffer.concat(parts), searchParams.get('batch') === '1', response));
    } else if (request.method === 'DELETE') {
      await mutate(async () => {
        const family = searchParams.get('family');
        const matches = Array.from(files.values()).filter(({ face }) => !face.builtin &&
          (root ? face.family === family : face.id === id));
        if (!matches.length) { response.writeHead(404).end(); return; }
        for (const { path, face } of matches) {
          await unlink(path).catch(error => { if (error.code !== 'ENOENT') throw error; });
          files.delete(face.id);
          evict(face.id + 'br'); evict(face.id + 'gzip');
        }
      });
    } else if (item && (request.method === 'GET' || request.method === 'HEAD')) {
      const format = item.face.format;
      const raw = format === 'ttf' || format === 'otf';
      const encoding = raw ? encodingFor(request.headers['accept-encoding']) : undefined;
      const bytes = request.method === 'HEAD' ? undefined : await binary(item, encoding);
      response.setHeader('Cache-Control', 'private, max-age=31536000, immutable');
      if (raw) response.setHeader('Vary', 'Accept-Encoding');
      if (encoding) response.setHeader('Content-Encoding', encoding);
      response.writeHead(200, { 'Content-Type': 'font/' + format }).end(bytes);
      return;
    } else if (!root || request.method !== 'GET') {
      response.writeHead(404).end(); return;
    }
    if (response.writableEnded) return;
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(await list()));
  }
  return Object.assign(handler, { list });
}
