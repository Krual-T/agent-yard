import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { create } from 'fontkit';

const limit = 32 * 1024 * 1024;
function describe(bytes: Buffer, builtin: boolean) {
  const signature = bytes.toString('latin1', 0, 4);
  const format = signature === 'wOF2' ? 'woff2' : signature === 'wOFF' ? 'woff' :
    signature === 'OTTO' ? 'otf' : bytes.readUInt32BE(0) === 65536 ? 'ttf' : null;
  if (!format || bytes.length > limit) throw Error('Unsupported font');
  const font = create(bytes);
  if (!('familyName' in font) || !font.numGlyphs) throw Error('Expected a single font');
  const family = font.familyName.trim();
  if (!/^[\p{L}\p{M}\p{N} ._+-]{1,120}$/u.test(family)) throw Error('Invalid family');
  const weight = font['OS/2']?.usWeightClass || 400;
  const mono = Boolean((font as unknown as { post?: { isFixedPitch: number } }).post?.isFixedPitch);
  return { id: createHash('sha256').update(bytes).digest('hex'), family, weight, mono,
    style: font.italicAngle ? 'italic' : 'normal', format, builtin };
}

export function fontLibrary(bundled: string, uploads: string) {
  const files = new Map<string, { path: string; face: ReturnType<typeof describe> }>();
  async function scan(root: string, builtin: boolean) {
    const entries = await readdir(root, { recursive: builtin, withFileTypes: true }).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    for (const entry of entries) {
      if (!entry.isFile() || !/\.(woff2?|[ot]tf)$/i.test(entry.name)) continue;
      const path = join(entry.parentPath, entry.name);
      try {
        const face = describe(await readFile(path), builtin);
        if (!files.has(face.id)) files.set(face.id, { path, face });
      } catch { console.warn('Skipping invalid font:', entry.name); }
    }
  }
  let ready: Promise<void> | undefined;
  return async (request: IncomingMessage, response: ServerResponse, path: string) => {
    await (ready ??= scan(bundled, true).then(() => scan(uploads, false)));
    response.setHeader('Cache-Control', 'no-store');
    const id = path.slice('/api/fonts/'.length);
    const item = files.get(id);
    if (path === '/api/fonts' && request.method === 'POST') {
      const parts: Buffer[] = [];
      let length = 0;
      for await (const chunk of request) {
        length += chunk.length;
        if (length > limit) { response.writeHead(413).end('Maximum size is 32 MiB'); return; }
        parts.push(chunk);
      }
      const bytes = Buffer.concat(parts);
      let face;
      try { face = describe(bytes, false); }
      catch { response.writeHead(400).end('Choose a valid TTF, OTF, WOFF or WOFF2 font.'); return; }
      for (const { face: other } of files.values()) {
        if (other.family === face.family && other.weight === face.weight && other.style === face.style) {
          response.writeHead(409).end('This font style is already installed.'); return;
        }
      }
      await mkdir(uploads, { recursive: true, mode: 0o700 });
      const target = join(uploads, face.id + '.' + face.format);
      await writeFile(target, bytes, { flag: 'wx', mode: 0o600 });
      files.set(face.id, { face, path: target });
    } else if (item && request.method === 'DELETE' && !item.face.builtin) {
      await unlink(item.path);
      files.delete(id);
    } else if (item && request.method === 'GET') {
      const bytes = await readFile(item.path);
      response.writeHead(200, { 'Content-Type': 'font/' + item.face.format }).end(bytes);
      return;
    } else if (path !== '/api/fonts' || request.method !== 'GET') {
      response.writeHead(404).end(); return;
    }
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(Array.from(files.values(), entry => entry.face)));
  };
}
