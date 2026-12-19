import { readdir, stat } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import type { AcpFileSearchItem } from '@agent-yard/agent-core';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  '.venv',
  'venv',
  '__pycache__',
  'dist',
  'build',
  '.next',
  '.nuxt',
  '.local',
  'worktrees',
  'target',
  '.cache',
  '.idea',
  '.vscode',
  '.pytest_cache',
  '.mypy_cache',
  'coverage',
]);

const ALLOWED_DOT_DIRS = new Set(['.agents', '.codex', '.claude', '.github', '.gemini']);

const MAX_DEPTH = 8;
const MAX_VISITED = 6000;
const CACHE_TTL_MS = 10_000;

interface CachedIndex {
  expiresAt: number;
  entries: AcpFileSearchItem[];
}

const indexCache = new Map<string, CachedIndex>();

async function walkWorkspace(root: string): Promise<AcpFileSearchItem[]> {
  const entries: AcpFileSearchItem[] = [];
  let visited = 0;

  async function visit(absDir: string, relDir: string, depth: number) {
    if (depth > MAX_DEPTH || visited >= MAX_VISITED) return;
    let dirents;
    try {
      dirents = await readdir(absDir, { withFileTypes: true });
    } catch {
      return;
    }
    const subdirs: Array<{ abs: string; rel: string }> = [];
    for (const dirent of dirents) {
      if (visited >= MAX_VISITED) break;
      const name = dirent.name;
      if (!name || name === '.' || name === '..') continue;
      if (dirent.isDirectory()) {
        if (IGNORED_DIRS.has(name)) continue;
        if (name.startsWith('.') && !ALLOWED_DOT_DIRS.has(name)) continue;
      }
      const relPath = relDir ? `${relDir}/${name}` : name;
      const fullPath = join(absDir, name);
      if (dirent.isDirectory()) {
        visited++;
        entries.push({ path: relPath, fullPath, kind: 'directory' });
        subdirs.push({ abs: fullPath, rel: relPath });
      } else if (dirent.isFile() || dirent.isSymbolicLink()) {
        visited++;
        entries.push({ path: relPath, fullPath, kind: 'file' });
      }
    }
    for (const sub of subdirs) {
      if (visited >= MAX_VISITED) break;
      await visit(sub.abs, sub.rel, depth + 1);
    }
  }

  await visit(root, '', 0);
  return entries;
}

async function loadWorkspaceIndex(cwd: string): Promise<AcpFileSearchItem[]> {
  const root = resolve(cwd);
  const now = Date.now();
  const cached = indexCache.get(root);
  if (cached && cached.expiresAt > now) return cached.entries;

  const info = await stat(root).catch(() => null);
  if (!info || !info.isDirectory()) return [];

  const entries = await walkWorkspace(root);
  if (indexCache.size > 24) {
    for (const [key, value] of indexCache) {
      if (value.expiresAt <= now) indexCache.delete(key);
    }
    if (indexCache.size > 24) {
      const oldest = indexCache.keys().next().value;
      if (oldest) indexCache.delete(oldest);
    }
  }
  indexCache.set(root, { expiresAt: now + CACHE_TTL_MS, entries });
  return entries;
}

function subsequenceScore(haystack: string, needle: string): number {
  let hi = 0;
  let consecutive = 0;
  let score = 0;
  for (let ni = 0; ni < needle.length; ni++) {
    const ch = needle[ni]!;
    const found = haystack.indexOf(ch, hi);
    if (found < 0) return -1;
    if (found === hi) consecutive++;
    else consecutive = 0;
    const atBoundary = found === 0 || haystack[found - 1] === '/' || haystack[found - 1] === '-' || haystack[found - 1] === '_' || haystack[found - 1] === '.';
    score += 1 + (consecutive > 0 ? 3 : 0) + (atBoundary ? 4 : 0);
    hi = found + 1;
  }
  return score;
}

function rankEntry(entry: AcpFileSearchItem, queryLower: string): number {
  const relLower = entry.path.toLowerCase();
  const baseLower = basename(relLower);
  const depthPenalty = (entry.path.match(/\//g)?.length ?? 0) * 2;
  const fileBonus = entry.kind === 'file' ? 6 : 0;

  if (!queryLower) {
    // Empty query: prefer top-level entries, files before deep subdirectories.
    return 1000 - depthPenalty * 20 + fileBonus - relLower.length * 0.1;
  }

  if (baseLower === queryLower) return 10_000 + fileBonus - depthPenalty;
  if (baseLower.startsWith(queryLower)) return 8_000 + fileBonus - depthPenalty - baseLower.length * 0.1;
  const baseIdx = baseLower.indexOf(queryLower);
  if (baseIdx >= 0) return 6_000 + fileBonus - baseIdx * 4 - depthPenalty;
  const relIdx = relLower.indexOf(queryLower);
  if (relIdx >= 0) return 4_000 + fileBonus - relIdx * 2 - depthPenalty;

  const baseFuzzy = subsequenceScore(baseLower, queryLower);
  if (baseFuzzy >= 0) return 2_500 + baseFuzzy * 10 + fileBonus - depthPenalty;
  const relFuzzy = subsequenceScore(relLower, queryLower);
  if (relFuzzy >= 0) return 1_000 + relFuzzy * 6 + fileBonus - depthPenalty;

  return -1;
}

/** Fast, bounded local workspace fuzzy file search for ACP `@` file references. */
export async function searchWorkspaceFiles(
  cwd: string,
  query = '',
  limit = 25,
): Promise<AcpFileSearchItem[]> {
  if (!cwd || cwd.includes('\0')) return [];
  const entries = await loadWorkspaceIndex(cwd);
  if (!entries.length) return [];
  const normalizedQuery = query.trim().replace(/^@+/, '').toLowerCase();
  const cappedLimit = Math.max(1, Math.min(100, Math.floor(limit) || 25));

  const scored: Array<{ entry: AcpFileSearchItem; score: number }> = [];
  for (const entry of entries) {
    const score = rankEntry(entry, normalizedQuery);
    if (score >= 0) scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path));
  return scored.slice(0, cappedLimit).map(item => item.entry);
}

export function clearWorkspaceFileSearchCache(cwd?: string) {
  if (cwd) indexCache.delete(resolve(cwd));
  else indexCache.clear();
}
