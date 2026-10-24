import { mkdir, writeFile, readFile, realpath, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { RpcError } from './codex.mjs';

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_BYTES = 15 * 1024 * 1024;
const fail = (message, status = 400) => new RpcError(message, { status });
const preview = text => { const value = text.trim().replace(/\s+/g, ' '); return value.length <= 80 ? value : value.slice(0, 79) + '…'; };

export async function createPastedText(codexHome, text) {
  if (typeof text !== 'string' || !text.length) throw fail('粘贴文本不能为空。');
  if (Buffer.byteLength(text) > MAX_BYTES) throw fail('粘贴文本超过 15 MiB。', 413);
  const id = randomUUID(), root = join(codexHome, 'attachments'), directory = join(root, id);
  await mkdir(root, { recursive: true, mode: 0o700 });
  await mkdir(directory, { mode: 0o700 });
  const path = join(directory, 'pasted-text.txt');
  await writeFile(path, text, { flag: 'wx', mode: 0o600 });
  return { id, path, preview: preview(text), characterCount: text.length };
}

export async function readPastedText(codexHome, id) {
  if (typeof id !== 'string' || !ID.test(id)) throw fail('粘贴文本标识无效。');
  const root = join(codexHome, 'attachments'), path = join(root, id, 'pasted-text.txt');
  let text;
  try {
    const canonicalRoot = await realpath(root);
    if (await realpath(path) !== join(canonicalRoot, id, 'pasted-text.txt') || !(await stat(path)).isFile()) throw fail('粘贴文本路径已变化。', 403);
    if ((await stat(path)).size > MAX_BYTES) throw fail('粘贴文本超过 15 MiB。', 413);
    text = await readFile(path, 'utf8');
  } catch (cause) {
    if (cause.code === 'ENOENT' || cause.code === 'ENOTDIR') throw fail('粘贴文本已不存在，请重新粘贴。', 404);
    throw cause;
  }
  return { id, path, preview: preview(text), characterCount: text.length, text };
}

export async function resolvePastedTexts(codexHome, ids = []) {
  if (!Array.isArray(ids) || ids.length > 32 || new Set(ids).size !== ids.length) throw fail('粘贴文本附件无效，最多添加 32 项。');
  return Promise.all(ids.map(id => readPastedText(codexHome, id)));
}
