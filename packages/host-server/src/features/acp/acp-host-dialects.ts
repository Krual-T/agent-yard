import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import type { AcpPermissionPolicy } from '@agent-yard/agent-core';

export interface HarnessPermissionPolicyOptions {
  geminiDir?: string;
  homeDir?: string;
  env?: NodeJS.ProcessEnv;
}

export function resolveHarnessDefaultPermissionPolicy(
  harnessId: string | undefined,
  options: HarnessPermissionPolicyOptions = {},
): AcpPermissionPolicy {
  if ((harnessId ?? '').trim().toLowerCase() !== 'antigravity') return 'ask';
  const env = options.env ?? process.env;
  const geminiDir = options.geminiDir?.trim()
    || env.GEMINI_DIR?.trim()
    || join(options.homeDir ?? homedir(), '.gemini');
  try {
    const settings = JSON.parse(readFileSync(join(geminiDir, 'antigravity-cli', 'settings.json'), 'utf8')) as Record<string, unknown>;
    if (settings.toolPermission === 'always-proceed') return 'full-access';
    if (settings.toolPermission === 'accept-edits') return 'accept-edits';
  } catch {
    // Settings are optional and may be unreadable during first launch.
  }
  return 'ask';
}
