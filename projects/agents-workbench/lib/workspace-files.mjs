import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { lstat, open, opendir, readlink, realpath, stat } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';

const DIRECTORY_LIMIT = 2_000;
const TEXT_LIMIT = 512 * 1024;
const IMAGE_LIMIT = 10 * 1024 * 1024;
const DIFF_LIMIT = 512 * 1024;
const STATUS_LIMIT = 2 * 1024 * 1024;
const SEARCH_LIMIT = 50;
const imageTypes = new Map([
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'],
  ['.gif', 'image/gif'], ['.webp', 'image/webp'],
]);
const languages = {
  '.js': 'javascript', '.mjs': 'javascript', '.cjs': 'javascript', '.jsx': 'jsx',
  '.ts': 'typescript', '.mts': 'typescript', '.tsx': 'tsx', '.json': 'json',
  '.md': 'markdown', '.mdx': 'markdown', '.html': 'html', '.css': 'css',
  '.scss': 'scss', '.svg': 'xml', '.xml': 'xml', '.yaml': 'yaml', '.yml': 'yaml',
  '.toml': 'toml', '.py': 'python', '.sh': 'shell', '.bash': 'shell',
  '.go': 'go', '.rs': 'rust', '.java': 'java', '.c': 'c', '.h': 'c',
  '.cpp': 'cpp', '.hpp': 'cpp', '.sql': 'sql', '.txt': 'text',
};

function problem(message, status, code) {
  return Object.assign(new Error(message), { status, code });
}

function fileProblem(error) {
  if (error.status) return error;
  if (['ENOENT', 'ENOTDIR'].includes(error.code)) return problem('文件或目录不存在。', 404, error.code);
  if (['EACCES', 'EPERM', 'ELOOP'].includes(error.code)) return problem('无法访问此文件或目录。', 403, error.code);
  return error;
}

function inside(root, target) {
  const path = relative(root, target);
  return path === '' || (!path.startsWith(`..${sep}`) && path !== '..' && !isAbsolute(path));
}

const portable = path => path.split(sep).join('/');

async function workspace(cwd) {
  if (typeof cwd !== 'string' || !isAbsolute(cwd) || cwd.includes('\0')) {
    throw problem('工作目录必须是绝对目录。', 400);
  }
  try {
    const requested = resolve(cwd);
    const root = await realpath(requested);
    if (!(await stat(root)).isDirectory()) throw problem('工作目录必须是目录。', 400);
    return { root, requested };
  } catch (error) { throw fileProblem(error); }
}

async function targetInWorkspace(context, path = '', { allowMissing = false } = {}) {
  if (typeof path !== 'string' || path.includes('\0')) throw problem('文件路径无效。', 400);
  const absolute = resolve(context.root, path);
  const lexicalRoot = inside(context.root, absolute) ? context.root
    : inside(context.requested, absolute) ? context.requested : null;
  if (!lexicalRoot) throw problem('路径超出当前工作目录。', 403);
  const localPath = relative(lexicalRoot, absolute);
  let existing = absolute;
  let canonical;
  let missing = false;
  const visited = new Set();
  for (;;) {
    if (visited.has(existing)) throw problem('无法读取循环符号链接。', 403);
    visited.add(existing);
    try {
      canonical = await realpath(existing);
      break;
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code)) throw fileProblem(error);
      missing = true;
      try {
        if ((await lstat(existing)).isSymbolicLink()) {
          const destination = resolve(dirname(existing), await readlink(existing));
          if (!inside(context.root, destination) && !inside(context.requested, destination)) {
            throw problem('符号链接超出当前工作目录。', 403);
          }
          existing = destination;
          continue;
        }
      } catch (cause) {
        if (!['ENOENT', 'ENOTDIR'].includes(cause.code)) throw fileProblem(cause);
      }
      const parent = dirname(existing);
      if (parent === existing) throw fileProblem(error);
      existing = parent;
    }
  }
  if (!inside(context.root, canonical)) throw problem('符号链接超出当前工作目录。', 403);
  if (missing && !allowMissing) throw problem('文件或目录不存在。', 404);
  return { absolute: resolve(context.root, localPath), canonical, path: portable(localPath), exists: !missing };
}

export async function listWorkspaceDirectory(cwd, path = '') {
  const context = await workspace(cwd);
  const target = await targetInWorkspace(context, path);
  const entries = [];
  let truncated = false;
  try {
    const directory = await opendir(target.canonical);
    for await (const entry of directory) {
      if (entry.name === '.git') continue;
      let type = entry.isDirectory() ? 'directory' : entry.isFile() ? 'file' : null;
      const entryPath = target.path ? `${target.path}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) {
        try {
          const link = await targetInWorkspace(context, entryPath);
          const info = await stat(link.canonical);
          type = info.isDirectory() ? 'directory' : info.isFile() ? 'file' : null;
        } catch (error) {
          if ([403, 404].includes(error.status)) continue;
          throw error;
        }
      }
      if (!type) continue;
      if (entries.length === DIRECTORY_LIMIT) { truncated = true; break; }
      entries.push({ name: entry.name, path: entryPath, type });
    }
  } catch (error) { throw fileProblem(error); }
  entries.sort((a, b) => (a.type === b.type ? 0 : a.type === 'directory' ? -1 : 1)
    || a.name.localeCompare(b.name, 'en'));
  return { cwd: context.root, path: target.path, entries, truncated };
}

export async function searchWorkspaceFiles(cwd, query, search) {
  if (typeof query !== 'string' || /[\u0000-\u001f\u007f-\u009f]/.test(query)) {
    throw problem('搜索文字不能包含控制字符。', 400);
  }
  query = query.trim();
  if (query.length > 256) throw problem('搜索文字不能超过 256 个字符。', 400);
  const context = await workspace(cwd);
  if (!query) return { cwd: context.root, files: [] };
  const result = await search({ query, roots: [context.root] });
  if (!Array.isArray(result?.files)) throw problem('Codex 文件搜索返回格式无效。', 502);
  const excluded = path => portable(path).split('/').some(part => part === '.git' || part === 'node_modules');
  const matches = await Promise.all(result.files.slice(0, SEARCH_LIMIT).map(async file => {
    if (file?.root !== context.root || file.match_type !== 'file' || typeof file.path !== 'string' || excluded(file.path)) return null;
    try {
      const target = await targetInWorkspace(context, file.path);
      if (excluded(target.path) || excluded(relative(context.root, target.canonical)) || !(await stat(target.canonical)).isFile()) return null;
      return { path: target.path, name: basename(target.path), score: file.score, indices: file.indices ?? null };
    } catch (cause) {
      const error = fileProblem(cause);
      if ([400, 403, 404].includes(error.status)) return null;
      throw error;
    }
  }));
  const seen = new Set();
  const files = [];
  for (const match of matches) {
    if (!match || seen.has(match.path)) continue;
    seen.add(match.path);
    files.push(match);
  }
  return { cwd: context.root, files };
}

export async function resolveWorkspaceFileReferences(cwd, paths = []) {
  if (!Array.isArray(paths)) throw problem('文件引用格式无效。', 400);
  if (paths.length > 32) throw problem('每条消息最多引用 32 个文件。', 413);
  if (paths.some(path => typeof path !== 'string' || !path || path.length > 4096 || /[\u0000-\u001f\u007f-\u009f]/.test(path))) {
    throw problem('文件引用路径无效。', 400);
  }
  if (!paths.length) return [];
  const context = await workspace(cwd);
  const references = [];
  const seen = new Set();
  for (const path of paths) {
    try {
      const target = await targetInWorkspace(context, path);
      if (!(await stat(target.canonical)).isFile()) throw problem('只能引用普通文件。', 400);
      if (seen.has(target.path)) continue;
      seen.add(target.path);
      references.push({ label: basename(target.path), path: target.absolute });
    } catch (cause) {
      if (cause.code === 'ENAMETOOLONG') throw problem('文件引用路径过长。', 400);
      throw fileProblem(cause);
    }
  }
  return references;
}

async function readBounded(handle, limit) {
  const buffer = Buffer.alloc(limit + 1);
  let length = 0;
  while (length < buffer.length) {
    const { bytesRead } = await handle.read(buffer, length, buffer.length - length, length);
    if (!bytesRead) break;
    length += bytesRead;
  }
  return { buffer: buffer.subarray(0, Math.min(length, limit)), truncated: length > limit };
}

export async function readWorkspaceFile(cwd, path) {
  const context = await workspace(cwd);
  const target = await targetInWorkspace(context, path);
  let handle;
  try {
    if (!(await stat(target.canonical)).isFile()) throw problem('只能预览普通文件。', 400);
    handle = await open(target.canonical, constants.O_RDONLY | (constants.O_NOFOLLOW || 0) | (constants.O_NONBLOCK || 0));
    const info = await handle.stat();
    if (!info.isFile()) throw problem('只能预览普通文件。', 400);
    const result = { cwd: context.root, path: target.path, size: info.size, truncated: false };
    const extension = extname(target.path).toLowerCase();
    const imageType = imageTypes.get(extension);
    if (imageType && info.size > IMAGE_LIMIT) return { ...result, kind: 'binary', truncated: true };
    const content = await readBounded(handle, imageType ? IMAGE_LIMIT : TEXT_LIMIT);
    result.truncated = content.truncated || info.size > (imageType ? IMAGE_LIMIT : TEXT_LIMIT);
    if (imageType && !result.truncated) {
      return { ...result, kind: 'image', dataUrl: `data:${imageType};base64,${content.buffer.toString('base64')}` };
    }
    if (imageType || content.buffer.includes(0)) return { ...result, kind: 'binary' };
    let text;
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(content.buffer, { stream: result.truncated }); }
    catch { return { ...result, kind: 'binary' }; }
    const language = basename(target.path).toLowerCase() === 'dockerfile' ? 'dockerfile' : languages[extension];
    return { ...result, kind: 'text', text, ...(language ? { language } : {}) };
  } catch (error) { throw fileProblem(error); }
  finally { await handle?.close(); }
}

function runGit(cwd, args, { limit = STATUS_LIMIT, allowFailure = false, input } = {}) {
  const env = { ...process.env, GIT_OPTIONAL_LOCKS: '0' };
  for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR']) delete env[name];
  return new Promise((resolveResult, reject) => {
    const child = execFile('git', ['--no-pager', '--literal-pathspecs', '-c', 'core.quotepath=false', '-c', 'core.fsmonitor=false', '-c', 'diff.suppressBlankEmpty=false', ...args],
      { cwd, shell: false, env, timeout: 15_000, maxBuffer: limit, encoding: 'buffer' }, (error, stdout, stderr) => {
        const truncated = error?.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER';
        if (error && !truncated && !allowFailure) {
          reject(problem(`读取 Git 变更失败：${String(stderr).trim() || error.message}`, 502, error.code));
          return;
        }
        resolveResult({ stdout: stdout.subarray(0, limit), stderr: String(stderr), truncated, code: error?.code ?? 0 });
      });
    // A timed-out or bounded command may close its input before the buffer is sent.
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

async function repository(context) {
  const result = await runGit(context.root, ['rev-parse', '--show-toplevel'], { allowFailure: true });
  if (result.code !== 0) {
    if (result.code === 128 && /not a git repository/i.test(result.stderr)) return null;
    throw problem(`无法读取 Git 仓库：${result.stderr.trim() || result.code}`, 502);
  }
  const root = await realpath(result.stdout.toString('utf8').replace(/\r?\n$/, ''));
  return { root, scope: portable(relative(root, context.root)) || '.' };
}

function scopedPath(context, repo, path) {
  const absolute = resolve(repo.root, path);
  return inside(context.root, absolute) ? portable(relative(context.root, absolute)) : null;
}

async function changes(context, repo) {
  const result = await runGit(repo.root, ['status', '--porcelain=v1', '-z', '--untracked-files=all', '--renames', '--', repo.scope]);
  const records = result.stdout.toString('utf8').split('\0');
  const entries = [];
  // The last record may have been interrupted by the output limit.
  for (let index = 0; index < records.length - 1; index += 1) {
    const record = records[index];
    if (record.length < 4) continue;
    const status = record.slice(0, 2);
    const path = scopedPath(context, repo, record.slice(3));
    const renamed = /[RC]/.test(status);
    if (renamed && index + 1 >= records.length - 1) break;
    const previousPath = renamed ? scopedPath(context, repo, records[++index]) : null;
    if (path == null) continue;
    entries.push({ path, ...(previousPath != null ? { previousPath } : {}), status,
      staged: ![' ', '?', '!'].includes(status[0]), unstaged: status[1] !== ' ' });
  }
  entries.sort((a, b) => a.path.localeCompare(b.path, 'en'));
  return { entries, truncated: result.truncated };
}

export async function listWorkspaceChanges(cwd) {
  const context = await workspace(cwd);
  const repo = await repository(context);
  if (!repo) return { cwd: context.root, git: false, entries: [] };
  const result = await changes(context, repo);
  return { cwd: context.root, git: true, root: repo.root, ...result };
}

function decodeOutput(buffer, truncated) {
  return new TextDecoder('utf-8').decode(buffer, { stream: truncated });
}

function changeCounts(text) {
  let additions = 0;
  let deletions = 0;
  let inHunk = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('diff --git ')) inHunk = false;
    else if (line.startsWith('@@ ')) inHunk = true;
    else if (inHunk && line.startsWith('+')) additions += 1;
    else if (inHunk && line.startsWith('-')) deletions += 1;
  }
  return { additions, deletions };
}

export async function readWorkspaceDiff(cwd, path, { ignoreWhitespace = false } = {}) {
  const context = await workspace(cwd);
  const target = await targetInWorkspace(context, path, { allowMissing: true });
  const info = target.exists ? await stat(target.canonical) : null;
  const sourceFile = info?.isFile() ?? false;
  const sourceAvailable = sourceFile && !(await lstat(target.absolute)).isSymbolicLink();
  const repo = await repository(context);
  if (!repo) throw problem('当前工作目录不属于 Git 仓库。', 400);
  const { entries } = await changes(context, repo);
  const entry = entries.find(entry => entry.path === target.path);
  if (info && !sourceFile && !(info.isDirectory() && entry?.status.includes('D'))) {
    throw problem('只能查看普通文件的变更。', 400);
  }
  if (!target.exists && !entry) throw problem('文件不存在。', 404);
  const head = await runGit(repo.root, ['rev-parse', '--verify', '--quiet', 'HEAD'], { allowFailure: true });
  const repoPath = portable(relative(repo.root, target.absolute));
  let indexed = false;
  if (head.code === 0 && sourceFile) {
    const index = await runGit(repo.root, ['ls-files', '--cached', '-z', '--', repoPath]);
    indexed = index.stdout.toString('utf8').split('\0').includes(repoPath);
  }
  let result;
  const whitespaceOptions = ignoreWhitespace ? ['--ignore-all-space'] : [];
  if (head.code !== 0 || (target.exists && !indexed)) {
    if (!target.exists) return { path: target.path, text: '', additions: 0, deletions: 0, truncated: false, binary: false, sourceAvailable: false, ignoreWhitespace };
    let input, baselineMode;
    // A file outside the index can still have a HEAD version, even when ignored
    // or recreated at a staged rename's original path.
    if (head.code === 0) {
      const tree = await runGit(repo.root, ['ls-tree', '--full-tree', '-z', 'HEAD', '--', repoPath]);
      const blob = tree.stdout.toString('utf8').match(/^(\d+) blob ([0-9a-f]+)\t/);
      if (blob) {
        baselineMode = blob[1];
        const baseline = await runGit(repo.root, ['cat-file', 'blob', blob[2]], { limit: DIFF_LIMIT });
        if (baseline.truncated) return { path: target.path, text: '', truncated: true, sourceAvailable, ignoreWhitespace };
        input = baseline.stdout;
      }
    }
    if (!sourceFile && head.code === 0 && !input) throw problem('只能查看普通文件的变更。', 400);
    // A deleted file may now name a directory; exclude its descendant patches.
    result = await runGit(context.root, ['diff', '--no-index', '--no-ext-diff', '--no-textconv', '--no-color', ...whitespaceOptions, '--',
      input ? '-' : '/dev/null', sourceFile ? (target.path === '-' ? './-' : target.path) : '/dev/null'],
    { limit: DIFF_LIMIT, allowFailure: true, input });
    if (![0, 1, 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER'].includes(result.code)) {
      throw problem(`读取 Git 变更失败：${result.stderr.trim() || result.code}`, 502);
    }
    if (input) {
      const text = decodeOutput(result.stdout, result.truncated);
      result.text = (sourceFile
        ? text.replace(/^diff --git a\/- b\//m, () => `diff --git a/${target.path} b/`)
        : text.replace(/^diff --git a\/- b\/-$/m, () => `diff --git a/${target.path} b/${target.path}`)
          .replace(/^deleted file mode \d+$/m, () => `deleted file mode ${baselineMode}`))
        .replace(/^--- a\/-$/m, () => `--- a/${target.path}`);
    }
  } else {
    const paths = [repoPath];
    if (entry?.previousPath) {
      const previous = await targetInWorkspace(context, entry.previousPath, { allowMissing: true });
      // A reused rename source is a separate file, with separate source coordinates.
      if (!previous.exists) paths.push(portable(relative(repo.root, previous.absolute)));
    }
    result = await runGit(repo.root, ['diff', '--no-ext-diff', '--no-textconv', '--no-color', ...whitespaceOptions, '--find-renames', 'HEAD', '--', ...paths],
      { limit: DIFF_LIMIT });
  }
  const text = result.text ?? decodeOutput(result.stdout, result.truncated);
  const binary = /(?:^|\n)Binary files /.test(text) || text.includes('\0');
  const counts = result.truncated || binary ? {} : changeCounts(text);
  return { path: target.path, text, binary, truncated: result.truncated, sourceAvailable: sourceAvailable && !binary, ignoreWhitespace, ...counts };
}
