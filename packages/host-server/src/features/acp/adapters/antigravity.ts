import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { promisify } from 'node:util';
import type { AcpPermissionPolicy } from '@agent-yard/agent-core';
import type { AcpHostAdapter, AcpHostAdapterContext, HarnessPermissionPolicyOptions } from './types.ts';

const execFileAsync = promisify(execFile);

const AGY_ACTIVE_CONVERSATION_RE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\s+.*?\s+(active|running)(?:\s+|$)/i;
const TRANSIENT_MODEL_KEY_RE = /unknown model key MODEL_PLACEHOLDER_\w+|failed to construct executor:\s*unknown model key/i;

/** Parse `agy conversations list` tabular stdout and return session IDs currently marked `active`. */
export function parseAgyActiveConversationIds(stdout: string): Set<string> {
  const active = new Set<string>();
  for (const rawLine of stdout.split(/\r?\n/)) {
    const match = AGY_ACTIVE_CONVERSATION_RE.exec(rawLine.trim());
    if (match?.[1]) active.add(match[1]);
  }
  return active;
}

export function isAntigravityTransientModelError(message: string): boolean {
  return TRANSIENT_MODEL_KEY_RE.test(message);
}

export function formatAntigravityPromptError(message: string): string {
  if (!isAntigravityTransientModelError(message)) return message;
  return `${message}（Antigravity 暂未能拉取可用模型列表，通常是代理连接抖动导致 loadCodeAssist EOF；请确认代理正常后重试）`;
}

export function resolveAntigravityPermissionPolicy(options: HarnessPermissionPolicyOptions = {}): AcpPermissionPolicy {
  const env = options.env ?? {};
  const geminiDir = options.geminiDir?.trim()
    || (typeof env.GEMINI_DIR === 'string' ? env.GEMINI_DIR.trim() : '')
    || (options.homeDir?.trim() ? join(options.homeDir.trim(), '.gemini') : '');
  if (!geminiDir) return 'ask';
  try {
    const settings = JSON.parse(readFileSync(join(geminiDir, 'antigravity-cli', 'settings.json'), 'utf8')) as Record<string, unknown>;
    if (settings.toolPermission === 'always-proceed') return 'full-access';
    if (settings.toolPermission === 'accept-edits') return 'accept-edits';
  } catch {
    // Settings are optional and may be unreadable during first launch.
  }
  return 'ask';
}

function isAgyBin(ctx: AcpHostAdapterContext): boolean {
  return ctx.bin.trim() !== '' && basename(ctx.bin) === 'agy';
}

export const antigravityHostAdapter: AcpHostAdapter = {
  id: 'antigravity',
  aliases: ['agy'],
  resolveDefaultPermissionPolicy(ctx) {
    return resolveAntigravityPermissionPolicy({
      ...(ctx.geminiDir !== undefined ? { geminiDir: ctx.geminiDir } : {}),
      ...(ctx.env !== undefined ? { env: ctx.env } : {}),
      ...(ctx.homeDir !== undefined ? { homeDir: ctx.homeDir } : {}),
    });
  },
  isTransientModelResolutionError: isAntigravityTransientModelError,
  formatPromptError(message) {
    return formatAntigravityPromptError(message);
  },
  async probeExternalActiveSessions(ctx) {
    if (!isAgyBin(ctx)) return null;
    try {
      const { stdout } = await execFileAsync(ctx.bin, ['conversations', 'list', '--limit', '0', '--sort', 'age'], {
        env: ctx.env ?? process.env,
        timeout: 5_000,
        maxBuffer: 2 * 1024 * 1024,
      });
      return parseAgyActiveConversationIds(stdout);
    } catch {
      return null;
    }
  },
  async deleteExternalSession(sessionId, ctx) {
    if (!isAgyBin(ctx)) return;
    try {
      await execFileAsync(ctx.bin, ['conversations', 'clean', '--yes', sessionId], {
        env: ctx.env ?? process.env,
        timeout: 15_000,
      });
    } catch (error) {
      const err = error as { stderr?: string; stdout?: string; message?: string };
      const combined = `${err.stderr ?? ''}\n${err.stdout ?? ''}\n${err.message ?? ''}`;
      if (!/no (?:saved )?conversations? (?:matched|found)|not found/i.test(combined)) {
        throw new Error(`Failed to permanently delete Antigravity conversation: ${combined.trim()}`);
      }
    }
  },
};
