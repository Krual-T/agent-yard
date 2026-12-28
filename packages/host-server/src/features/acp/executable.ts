import { accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { delimiter, isAbsolute, join } from 'node:path';

function isExecutableFile(path: string): boolean {
  try {
    accessSync(path, constants.X_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Resolve a harness executable the way an interactive user shell would find it:
 * `PATH` first, then the per-user bin directories that login shells add but
 * systemd services do not inherit (for example `~/.local/bin`, where the
 * Antigravity CLI installer places `agy`).
 */
export function resolveExecutable(
  bin: string,
  env: NodeJS.ProcessEnv = process.env,
  home: string = env.HOME?.trim() || homedir(),
): string | null {
  if (!bin || !bin.trim()) return null;
  if (isAbsolute(bin) || bin.includes('/')) return isExecutableFile(bin) ? bin : null;
  const dirs = (env.PATH ?? '').split(delimiter).filter(Boolean);
  const fallbacks = [join(home, '.local', 'bin'), join(home, 'bin')];
  for (const dir of [...dirs, ...fallbacks]) {
    const candidate = join(dir, bin);
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

export function isExecutableAvailable(
  bin: string,
  env: NodeJS.ProcessEnv = process.env,
  home?: string,
): boolean {
  return resolveExecutable(bin, env, home) !== null;
}
