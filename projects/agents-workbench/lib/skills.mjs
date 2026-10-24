import { constants } from 'node:fs';
import { open, readlink, realpath, stat } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';

const TEXT_LIMIT = 512 * 1024;
const IMAGE_LIMIT = 10 * 1024 * 1024;
const scopes = new Set(['user', 'repo', 'system', 'admin']);
const imageTypes = new Map([
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'], ['.webp', 'image/webp'],
]);

export function skillError(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}

function protocolError() {
  return skillError('Codex 技能列表返回格式无效。', 502, 'SKILLS_PROTOCOL_INVALID');
}

function nullableString(value) {
  if (value == null) return null;
  if (typeof value !== 'string') throw protocolError();
  return value;
}

function localPath(value) {
  return typeof value === 'string' && isAbsolute(value) && !value.includes('\0');
}

export function projectSkillsEntry(entry) {
  if (!entry || typeof entry !== 'object' || typeof entry.cwd !== 'string'
    || !Array.isArray(entry.skills) || !Array.isArray(entry.errors)) throw protocolError();
  const skills = entry.skills.map(skill => {
    if (!skill || typeof skill !== 'object' || typeof skill.name !== 'string' || !skill.name
      || typeof skill.path !== 'string' || typeof skill.description !== 'string'
      || typeof skill.enabled !== 'boolean' || !scopes.has(skill.scope)) throw protocolError();
    const face = skill.interface;
    if (face != null && (typeof face !== 'object' || Array.isArray(face))) throw protocolError();
    return {
      name: skill.name, path: skill.path, scope: skill.scope, enabled: skill.enabled, description: skill.description,
      shortDescription: nullableString(skill.shortDescription), pluginId: nullableString(skill.pluginId),
      interface: face == null ? null : Object.fromEntries(['displayName', 'shortDescription', 'defaultPrompt', 'brandColor']
        .map(key => [key, nullableString(face[key])])),
      icons: ['small', 'large'].filter(size => {
        const path = face?.[size === 'small' ? 'iconSmall' : 'iconLarge'];
        return localPath(path) && imageTypes.has(extname(path).toLowerCase());
      }),
    };
  });
  const errors = entry.errors.map(item => {
    if (!item || typeof item.path !== 'string' || typeof item.message !== 'string') throw protocolError();
    return { path: item.path, message: item.message };
  });
  return { cwd: entry.cwd, skills, errors };
}

function inside(root, target) {
  const path = relative(root, target);
  return path === '' || path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}

function fileError(cause) {
  if (cause.status) return cause;
  if (['ENOENT', 'ENOTDIR'].includes(cause.code)) return skillError('技能文件不存在，请刷新技能列表。', 404, 'SKILL_FILE_NOT_FOUND');
  if (['EACCES', 'EPERM', 'ELOOP'].includes(cause.code)) return skillError('无法访问这个技能文件。', 403, 'SKILL_FILE_FORBIDDEN');
  return skillError('技能文件读取失败。', 500, 'SKILL_FILE_READ_FAILED');
}

function unsupported(message = '这个技能暂不支持本地预览。') {
  return skillError(message, 415, 'SKILL_PREVIEW_UNSUPPORTED');
}

function staleFile() {
  return skillError('技能文件已变化，请刷新后重试。', 409, 'SKILLS_STALE');
}

async function resource(skill, size) {
  if (!localPath(skill.path) || basename(resolve(skill.path)) !== 'SKILL.md') throw unsupported();
  const root = await realpath(dirname(skill.path));
  const document = await realpath(skill.path);
  if (!inside(root, document)) throw skillError('技能正文指向了技能目录外的文件。', 403, 'SKILL_FILE_FORBIDDEN');
  if (size === undefined) return { canonical: document, limit: TEXT_LIMIT };
  if (!['small', 'large'].includes(size)) throw skillError('图标尺寸无效。', 400, 'SKILL_INPUT_INVALID');
  const path = skill.interface?.[size === 'small' ? 'iconSmall' : 'iconLarge'];
  if (!localPath(path)) throw unsupported('这个技能没有可预览的本地图标。');
  const mime = imageTypes.get(extname(path).toLowerCase());
  if (!mime) throw unsupported('这个图标格式暂不支持预览。');
  const canonical = await realpath(path);
  if (!inside(root, canonical)) throw skillError('图标指向了技能目录外的文件。', 403, 'SKILL_FILE_FORBIDDEN');
  return { canonical, limit: IMAGE_LIMIT, mime };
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

async function readResource(skill, size) {
  let handle;
  try {
    const target = await resource(skill, size);
    if (process.platform !== 'linux' || !constants.O_NOFOLLOW || !constants.O_NONBLOCK) {
      throw skillError('当前环境无法核对技能文件的实际读取目标。', 501, 'SKILL_FILE_VERIFICATION_UNAVAILABLE');
    }
    const expected = await stat(target.canonical);
    if (!expected.isFile()) throw unsupported('只能预览普通技能文件。');
    handle = await open(target.canonical, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const info = await handle.stat();
    if (!info.isFile()) throw unsupported('只能预览普通技能文件。');
    if (info.dev !== expected.dev || info.ino !== expected.ino) throw staleFile();
    let actual;
    try { actual = await readlink(`/proc/self/fd/${handle.fd}`); }
    catch { throw skillError('当前环境无法核对技能文件的实际读取目标。', 501, 'SKILL_FILE_VERIFICATION_UNAVAILABLE'); }
    if (actual !== target.canonical) throw staleFile();
    if (info.size > target.limit) throw skillError('技能文件过大，无法完整预览。', 413, 'SKILL_FILE_TOO_LARGE');
    const buffer = Buffer.alloc(target.limit + 1);
    let length = 0;
    while (length < buffer.length) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length);
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > target.limit) throw skillError('技能文件过大，无法完整预览。', 413, 'SKILL_FILE_TOO_LARGE');
    const content = buffer.subarray(0, length);
    if (size !== undefined) {
      if (!validImage(content, target.mime)) throw unsupported('图标内容与图片格式不匹配。');
      return { mime: target.mime, content };
    }
    if (content.includes(0)) throw unsupported('技能正文不是 UTF-8 文本。');
    try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(content); }
    catch { throw unsupported('技能正文不是 UTF-8 文本。'); }
  } catch (cause) { throw fileError(cause); }
  finally { await handle?.close(); }
}

export function readSkillDocument(skill) { return readResource(skill); }
export function readSkillIcon(skill, size = 'small') { return readResource(skill, size); }
