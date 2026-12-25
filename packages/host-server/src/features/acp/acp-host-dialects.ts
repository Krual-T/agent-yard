import { homedir } from 'node:os';
import type { AcpPermissionPolicy } from '@agent-yard/agent-core';
import { getAcpHostAdapter } from './adapters/index.ts';
import type { HarnessPermissionPolicyOptions } from './adapters/types.ts';

export type { HarnessPermissionPolicyOptions } from './adapters/types.ts';

export function resolveHarnessDefaultPermissionPolicy(
  harnessId: string | undefined,
  options: HarnessPermissionPolicyOptions = {},
): AcpPermissionPolicy {
  return getAcpHostAdapter(harnessId).resolveDefaultPermissionPolicy?.({
    harnessId: harnessId ?? '',
    bin: '',
    ...options,
    env: options.env ?? process.env,
    homeDir: options.homeDir ?? homedir(),
  }) ?? 'ask';
}
