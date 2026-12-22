export type HookTrustStatus = 'managed' | 'untrusted' | 'trusted' | 'modified';

export interface HookEntry {
  key: string;
  eventName: string;
  matcher?: string | null;
  sourcePath: string;
  source?: string;
  enabled: boolean;
  isManaged?: boolean;
  currentHash?: string;
  trustStatus: HookTrustStatus | string;
  command?: string;
  server?: string;
  tool?: string;
}

export interface HookListGroup {
  cwd: string;
  hooks: HookEntry[];
  warnings: string[];
  errors: { message: string }[];
}

export interface HookConfigEdit {
  keyPath: string;
  value: unknown;
  mergeStrategy: 'upsert';
}

export type HookBatchWriteParams = {
  edits: HookConfigEdit[];
  filePath: null;
  expectedVersion: null;
  reloadUserConfig: true;
};

export function needsHookTrust(hook: HookEntry): boolean {
  if (hook.isManaged || hook.trustStatus === 'managed') return false;
  return (hook.trustStatus === 'untrusted' || hook.trustStatus === 'modified') && Boolean(hook.currentHash);
}

export function canToggleHook(hook: HookEntry): boolean {
  return !hook.isManaged && hook.trustStatus !== 'managed' && hook.trustStatus === 'trusted';
}

export function pendingReviewHooks(groups: readonly HookListGroup[] | undefined): HookEntry[] {
  if (!groups?.length) return [];
  const seen = new Set<string>();
  const pending: HookEntry[] = [];
  for (const group of groups) {
    for (const hook of group.hooks) {
      if (!hook.enabled || !needsHookTrust(hook) || seen.has(hook.key)) continue;
      seen.add(hook.key);
      pending.push(hook);
    }
  }
  return pending;
}

export function hookTrustStatusLabel(hook: HookEntry): string {
  if (hook.isManaged || hook.trustStatus === 'managed') return 'Managed';
  if (!hook.enabled) return 'Disabled';
  if (hook.trustStatus === 'untrusted') return 'Untrusted';
  if (hook.trustStatus === 'modified') return 'Modified';
  if (hook.trustStatus === 'trusted') return 'Trusted';
  return String(hook.trustStatus);
}

export function hookSummary(hook: HookEntry): string {
  const target = hook.command ?? [hook.server, hook.tool].filter(Boolean).join(' / ');
  const parts = [hook.matcher ? `matcher: ${hook.matcher}` : '', target].filter(Boolean);
  return parts.join(' · ');
}

function hookStatePath(key: string, field: 'trusted_hash' | 'enabled'): string {
  return `hooks.state.${JSON.stringify(key)}.${field}`;
}

export function buildHookTrustEdits(hooks: readonly HookEntry[]): HookBatchWriteParams {
  const edits: HookConfigEdit[] = [];
  const seen = new Set<string>();
  for (const hook of hooks) {
    if (!needsHookTrust(hook) || !hook.currentHash || seen.has(hook.key)) continue;
    seen.add(hook.key);
    edits.push(
      { keyPath: hookStatePath(hook.key, 'trusted_hash'), value: hook.currentHash, mergeStrategy: 'upsert' },
      { keyPath: hookStatePath(hook.key, 'enabled'), value: true, mergeStrategy: 'upsert' },
    );
  }
  return { edits, filePath: null, expectedVersion: null, reloadUserConfig: true };
}

export function buildHookEnabledEdits(hook: HookEntry, enabled: boolean): HookBatchWriteParams {
  if (hook.isManaged || hook.trustStatus === 'managed') {
    return { edits: [], filePath: null, expectedVersion: null, reloadUserConfig: true };
  }
  return {
    edits: [{ keyPath: hookStatePath(hook.key, 'enabled'), value: enabled, mergeStrategy: 'upsert' }],
    filePath: null,
    expectedVersion: null,
    reloadUserConfig: true,
  };
}
