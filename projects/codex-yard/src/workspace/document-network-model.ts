import { Marked, walkTokens, type Token, type Tokens } from 'marked';
import { splitMarkdownFrontmatter } from './markdown-frontmatter.ts';
import { fileFromLink } from './output-types.ts';

type Reference = { href: string; wiki?: boolean };
export type NetworkDocument = { path: string; title: string; tags: string[]; aliases: string[]; characters: number; references: Reference[] };
export type DocumentNetworkData = {
  documents: NetworkDocument[];
  edges: { source: string; target: string }[];
  unresolved: { source: string; href: string }[];
  notes: string[];
};

export const networkScopeKey = (hostId: string, root: string) => 'document-network-scope:' + JSON.stringify([hostId, root.replace(/\/+$/, '') || '/']);

/** A saved scope is relative to its project, including the empty string for the whole project. */
export function networkScopeDirectory(value: unknown): string | undefined {
  if (typeof value !== 'string' || /[\\\0]/.test(value)) return;
  return value === '' || value.split('/').every(part => part && part !== '.' && part !== '..') ? value : undefined;
}

export function networkNeighborhood(center: string, edges: DocumentNetworkData['edges'], depth: number) {
  const adjacent = new Map<string, Set<string>>();
  for (const { source, target } of edges) {
    if (!adjacent.has(source)) adjacent.set(source, new Set());
    if (!adjacent.has(target)) adjacent.set(target, new Set());
    adjacent.get(source)!.add(target); adjacent.get(target)!.add(source);
  }
  const found = new Set([center]);
  let frontier = [center];
  for (let step = 0; step < depth; step++) {
    const next: string[] = [];
    for (const path of frontier) for (const neighbor of adjacent.get(path) ?? []) if (!found.has(neighbor)) {
      found.add(neighbor); next.push(neighbor);
    }
    frontier = next;
  }
  return found;
}

const parser = new Marked({ extensions: [{ name: 'wikilink', level: 'inline', start: text => text.indexOf('[['), tokenizer(text) {
  const match = /^\[\[([^\]\n]+)\]\]/.exec(text);
  if (match) return { type: 'wikilink', raw: match[0], href: match[1]!.split('|')[0]!.trim() };
} }] });
const markdown = /\.m(?:d|arkdown)$/i;
const strings = (value: unknown): string[] => (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === 'string');
const dirname = (path: string) => path.slice(0, path.lastIndexOf('/')) || '/';
const within = (root: string, path: string) => path.startsWith(root.replace(/\/+$/, '') + '/');

export function networkDocument(path: string, text: string): NetworkDocument {
  const { metadata, body } = splitMarkdownFrontmatter(text);
  const fields = new Map(metadata?.fields.map(field => [field.key, field.value]));
  const references: Reference[] = [];
  const tags = new Set(strings(fields.get('tags')).flatMap(tag => tag.split(/[,\s]+/)).map(tag => tag.replace(/^#/, '')).filter(Boolean));
  function links(text: string, bodyTags = false) {
    walkTokens(parser.lexer(text), (token: Token) => {
      if (token.type === 'link') references.push({ href: (token as Tokens.Link).href });
      if (token.type === 'wikilink') references.push({ href: String(token.href), wiki: true });
      if (bodyTags && token.type === 'text' && !('tokens' in token)) {
        for (const match of token.text.matchAll(/(?:^|\s)#([\p{L}\p{N}_][\p{L}\p{N}_/-]*)/gu)) tags.add(match[1]!);
      }
    });
  }
  links(body, true);
  const seen = new Set<unknown>();
  function properties(value: unknown, key = '', depth = 0) {
    if (depth > 12 || seen.has(value)) return;
    if (Array.isArray(value) || value instanceof Map) {
      seen.add(value);
      if (value instanceof Map) for (const [name, item] of value) properties(item, String(name), depth + 1);
      else for (const item of value) properties(item, key, depth + 1);
    } else if (typeof value === 'string') {
      links(value);
      if (/^(resource|path|url|link)$/i.test(key)) references.push({ href: value });
    }
  }
  for (const field of metadata?.fields ?? []) properties(field.value, field.key);
  return { path, title: strings(fields.get('title'))[0] || /^#\s+(.+)$/m.exec(body)?.[1] || path.split('/').at(-1)!,
    tags: [...tags].sort(), aliases: strings(fields.get('aliases')), characters: Array.from(body).length, references };
}

function destination(reference: Reference, source: string, root: string, paths: Set<string>, names: Map<string, string[]>): string | null | undefined {
  let href = reference.href;
  if (!href || href.startsWith('#') || /^(?!file:|sandbox:)[a-z][\w+.-]*:/i.test(href)) return;
  if (reference.wiki) {
    href = href.split('#')[0]!;
    try { href = decodeURIComponent(href); } catch { return null; }
    if (!href) return;
    if (!markdown.test(href)) {
      // Embedded attachments and other explicit extensions do not become notes.
      if (/\.[\w]+$/.test(href)) return;
      href += '.md';
    }
    for (const cwd of [dirname(source), root]) {
      const path = fileFromLink(href, cwd)?.path;
      if (path && paths.has(path)) return path;
    }
    if (!href.includes('/')) {
      const candidates = names.get(href.replace(markdown, '').toLocaleLowerCase());
      if (candidates?.length === 1) return candidates[0];
    }
  }
  const path = fileFromLink(href, dirname(source))?.path;
  if (!path || !markdown.test(path) || !within(root, path)) return;
  return paths.has(path) ? path : null;
}

export function connectDocuments(root: string, documents: NetworkDocument[], notes: string[] = []): DocumentNetworkData {
  const paths = new Set(documents.map(document => document.path));
  const names = new Map<string, string[]>();
  for (const document of documents) {
    for (const key of new Set([document.path.split('/').at(-1)!.replace(markdown, ''), document.title, ...document.aliases].map(name => name.toLocaleLowerCase()))) {
      names.set(key, [...(names.get(key) ?? []), document.path]);
    }
  }
  const edges: DocumentNetworkData['edges'] = [], unresolved: DocumentNetworkData['unresolved'] = [];
  for (const document of documents) {
    const linked = new Set<string>(), missing = new Set<string>();
    for (const reference of document.references) {
      const target = destination(reference, document.path, root, paths, names);
      if (target === null) missing.add(reference.href);
      else if (target && target !== document.path) linked.add(target);
    }
    for (const target of linked) edges.push({ source: document.path, target });
    for (const href of missing) unresolved.push({ source: document.path, href });
  }
  return { documents, edges, unresolved, notes };
}

export type NetworkFileAccess = {
  list(directory: string): Promise<{ entries: { name: string; path: string; type: 'file' | 'directory'; isSymlink?: boolean }[] }>;
  read(path: string): Promise<string>;
};

/** A disposable, bounded index built through the existing selected-host file transport. */
export async function scanDocumentNetwork(root: string, access: NetworkFileAccess, signal: AbortSignal, progress?: (count: number) => void,
  limits = { documents: 2000, directories: 500, characters: 8_000_000 }): Promise<DocumentNetworkData> {
  const directories = [''], files = new Set<string>(), documents: NetworkDocument[] = [], notes = new Set<string>();
  let visited = 0, characters = 0;
  const ignored = new Set(['node_modules', 'vendor', 'worktrees', 'dist', 'build', 'coverage']);
  while (directories.length && files.size < limits.documents && visited < limits.directories) {
    signal.throwIfAborted();
    const batch = directories.splice(0, Math.min(6, limits.directories - visited));
    const results = await Promise.all(batch.map(async directory => {
      try { return { directory, ...await access.list(directory) }; }
      catch (error) {
        signal.throwIfAborted();
        if (!directory) throw error;
        notes.add('无法读取目录：' + directory);
        return { directory, entries: [] };
      }
    }));
    visited += batch.length;
    for (const result of results) for (const entry of result.entries) {
      if (entry.isSymlink || entry.name.startsWith('.') || entry.path.startsWith('/') || entry.path.split('/').includes('..')) continue;
      if (entry.type === 'directory' && !ignored.has(entry.name)) directories.push(entry.path);
      else if (entry.type === 'file' && markdown.test(entry.name)) {
        if (files.size === limits.documents) { notes.add('已达到 ' + limits.documents + ' 篇文档上限，请缩小范围。'); break; }
        files.add(entry.path);
      }
    }
  }
  if (directories.length) notes.add('目录扫描未完成，请缩小范围。');
  const pending = [...files];
  while (pending.length && characters < limits.characters) {
    signal.throwIfAborted();
    const batch = pending.splice(0, 6);
    const results = await Promise.all(batch.map(async path => {
      try { return { path, text: await access.read(root.replace(/\/+$/, '') + '/' + path) }; }
      catch { signal.throwIfAborted(); notes.add('未读取文档（权限、大小或传输错误）：' + path); return null; }
    }));
    signal.throwIfAborted();
    for (const result of results) if (result) {
      characters += result.text.length;
      if (characters > limits.characters) { notes.add('已达到字符读取上限，请缩小范围。'); break; }
      documents.push(networkDocument(root.replace(/\/+$/, '') + '/' + result.path, result.text));
    }
    progress?.(documents.length);
  }
  if (pending.length) notes.add('文档读取未完成，请缩小范围。');
  return connectDocuments(root, documents, [...notes]);
}

/** Stable force layout; the view bounds drawing separately from the index size. */
export function documentNetworkLayout(paths: string[], edges: DocumentNetworkData['edges'],
  { width = 680, height = 420, linkDistance = 100 }: { width?: number; height?: number; linkDistance?: number } = {}) {
  const nodes = paths.map((path, index) => ({ path, x: Math.cos(index * 2.39996) * Math.sqrt(index + 1) * 18,
    y: Math.sin(index * 2.39996) * Math.sqrt(index + 1) * 18 }));
  const byPath = new Map(nodes.map(node => [node.path, node]));
  const links = edges.map(edge => [byPath.get(edge.source), byPath.get(edge.target)] as const).filter(pair => pair[0] && pair[1]);
  for (let step = 0; step < 100; step++) {
    const cooling = (1 - step / 100) * 0.5;
    for (let a = 0; a < nodes.length; a++) {
      const node = nodes[a]!;
      for (let b = a + 1; b < nodes.length; b++) {
        const other = nodes[b]!, dx = node.x - other.x, dy = node.y - other.y;
        const distance = Math.max(20, dx * dx + dy * dy), force = 600 / distance * cooling;
        node.x += dx * force; node.y += dy * force; other.x -= dx * force; other.y -= dy * force;
      }
      node.x *= 0.995; node.y *= 0.995;
    }
    for (const [source, target] of links) {
      const dx = target!.x - source!.x, dy = target!.y - source!.y;
      const force = (Math.hypot(dx, dy) - linkDistance) / Math.max(1, Math.hypot(dx, dy)) * 0.08 * cooling;
      source!.x += dx * force; source!.y += dy * force; target!.x -= dx * force; target!.y -= dy * force;
    }
  }
  const scale = Math.min(1.8, Math.max(20, width / 2 - 85) / Math.max(1, ...nodes.map(node => Math.abs(node.x))),
    Math.max(20, height / 2 - 65) / Math.max(1, ...nodes.map(node => Math.abs(node.y))));
  return nodes.map(node => ({ ...node, x: width / 2 + node.x * scale, y: height / 2 + node.y * scale }));
}
