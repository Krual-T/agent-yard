import type { AcpContextUsage, AcpPermissionPolicy, AcpTranscriptEvent } from '@agent-yard/agent-core';

export interface HarnessPermissionPolicyOptions {
  geminiDir?: string;
  homeDir?: string;
  env?: NodeJS.ProcessEnv;
}

export interface AcpHostAdapterContext {
  harnessId: string;
  bin: string;
  args?: readonly string[];
  env?: NodeJS.ProcessEnv;
  geminiDir?: string;
  homeDir?: string;
}

export interface AcpExternalLineageCandidate {
  parentSessionId: string;
  transcriptPath: string;
  mtimeMs: number;
  size: number;
}

export interface AcpExternalLineageScanResult {
  children: Array<{ harness: string; hostId: string; threadId: string }>;
  incompleteTail: boolean;
}

export interface AcpSessionMetaBuildOptions {
  agentCapabilities?: Record<string, unknown> | null;
  sidechat?: boolean;
  systemPromptAppend?: string;
}

export interface AcpHostAdapter {
  readonly id: string;
  readonly aliases?: readonly string[];
  buildSessionMeta?(options: AcpSessionMetaBuildOptions): Record<string, unknown> | undefined;
  resolveDefaultPermissionPolicy?(ctx: AcpHostAdapterContext): AcpPermissionPolicy;
  isTransientModelResolutionError?(message: string): boolean;
  formatPromptError?(message: string): string | null;
  probeExternalActiveSessions?(ctx: AcpHostAdapterContext): Promise<ReadonlySet<string> | null>;
  deleteExternalSession?(sessionId: string, ctx: AcpHostAdapterContext): Promise<void>;
  enrichReplayedEvents?(
    sessionId: string,
    events: AcpTranscriptEvent[],
    ctx: AcpHostAdapterContext,
  ): Promise<AcpTranscriptEvent[]>;
  readReplayedUsage?(
    sessionId: string,
    ctx: AcpHostAdapterContext,
  ): Promise<AcpContextUsage | null>;
  hasExternalSession?(sessionId: string, ctx: AcpHostAdapterContext): boolean;
  listExternalLineageCandidates?(ctx: AcpHostAdapterContext): Promise<AcpExternalLineageCandidate[]>;
  scanExternalLineageTranscript?(transcriptPath: string): Promise<AcpExternalLineageScanResult | null>;
}
