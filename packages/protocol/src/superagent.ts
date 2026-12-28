export type SuperAgentMandateMode = 'observe' | 'confirm' | 'auto';
export type SuperAgentTicketStatus =
  | 'open'
  | 'running'
  | 'waiting_human'
  | 'ready'
  | 'done'
  | 'stopped'
  | 'uncertain';
export type SuperAgentApprovalStatus = 'not_required' | 'pending' | 'approved' | 'rejected';
export type SuperAgentOutboxStatus = 'pending_approval' | 'queued' | 'sending' | 'sent' | 'failed' | 'cancelled';

export interface SuperAgentEventEnvelope {
  sourceId: string;
  nativeEventId: string;
  eventType: string;
  threadKey?: string | null;
  actorId?: string | null;
  actorName?: string | null;
  /** 标记来自已授权人类的显式指令（允许走高优通道/steer） */
  isHumanDirect?: boolean;
  /** 标记紧急人工指令（运行中优先尝试 turn/steer） */
  urgent?: boolean;
  summary: string;
  payload?: unknown;
  occurredAt?: number; // Unix ms，默认 now()
}

export type SuperAgentSourceConfig =
  | {
      id: string;
      kind: 'schedule';
      enabled?: boolean;
      rrule: string;
      timeZone: string;
      eventType: string;
      summary: string;
      payload?: unknown;
      defaultMode?: SuperAgentMandateMode;
    }
  | {
      id: string;
      kind: 'stream-command';
      enabled?: boolean;
      command: string;
      args?: string[];
      cwd?: string;
      env?: Record<string, string>;
      restartBackoffMs?: number;
      defaultMode?: SuperAgentMandateMode;
    }
  | {
      id: string;
      kind: 'poll-command';
      enabled?: boolean;
      command: string;
      args?: string[];
      cwd?: string;
      env?: Record<string, string>;
      intervalMs: number;
      eventType: string;
      defaultMode?: SuperAgentMandateMode;
    }
  | {
      id: string;
      kind: 'webhook';
      enabled?: boolean;
      defaultMode?: SuperAgentMandateMode;
    };

export type SuperAgentSinkConfig =
  | { id: string; kind: 'yard-notification'; enabled?: boolean }
  | {
      id: string;
      kind: 'command-sink';
      enabled?: boolean;
      command: string;
      args?: string[];
      cwd?: string;
      env?: Record<string, string>;
      timeoutMs?: number;
    };

export interface SuperAgentPolicyRule {
  id: string;
  sourceIds?: string[];
  eventTypes?: string[];
  /** 仅匹配这些 actorId（省略表示不限） */
  allowedActors?: string[];
  /** 正则匹配 summary，命中则忽略或动作 */
  summaryPattern?: string;
  action: 'ignore' | 'observe' | 'confirm' | 'auto';
}

export interface SuperAgentProfileConfig {
  id: string;
  name: string;
  enabled: boolean;
  workspaceCwd: string;
  projectId?: string | null;
  hostId?: string; // 默认 'local'
  router: {
    engine?: 'codex'; // Stage 1 固定 'codex'
    model?: string | null;
    reasoningEffort?: string | null;
    systemPromptPath?: string | null; // 相对 workspaceCwd，默认 AGENTS.md
    stateFilePath?: string | null;    // Router 轮换账本路径，如 memory/project-state.md
    debounceMs?: number;              // 默认 5000
    maxBatchSize?: number;            // 默认 16
    inlineCharLimit?: number;         // 默认 2048
    maxBatchesBeforeRotate?: number;  // 默认 40
    rotateRrule?: string | null;      // 可选定时轮换 RRULE
    rotateTimeZone?: string;          // 默认 'Asia/Shanghai'
  };
  worker: {
    engine?: 'codex';
    model?: string | null;
    reasoningEffort?: string | null;
    maxConcurrent?: number;           // 默认 3（人工唤醒额外 +1 槽位）
    defaultCwd?: string | null;
  };
  defaultMode: SuperAgentMandateMode; // 默认建议 'observe'
  trustedHumanActors?: string[];      // 允许触发 urgent/steer 与直接指令的 actorId 列表
  policyRules?: SuperAgentPolicyRule[];
  sources: SuperAgentSourceConfig[];
  sinks?: SuperAgentSinkConfig[];
}

export interface SuperAgentTriggerRecord {
  id: string;
  profileId: string;
  sourceId: string;
  nativeEventId: string;
  eventType: string;
  threadKey: string | null;
  actorId: string | null;
  actorName: string | null;
  isHumanDirect: boolean;
  urgent: boolean;
  summary: string;
  payloadResourceId: string | null;
  decision: 'pending' | 'ignored' | 'routed_to_router' | 'routed_to_ticket' | 'observed_only';
  effectiveMode: SuperAgentMandateMode | null;
  ticketId: string | null;
  occurredAt: number;
  createdAt: number;
}

export interface SuperAgentTicketRecord {
  id: string;
  profileId: string;
  title: string;
  status: SuperAgentTicketStatus;
  mandateMode: SuperAgentMandateMode;
  mandateRevoked: boolean;
  hostId: string;
  cwd: string;
  workerThreadId: string | null;
  routerThreadId: string | null;
  summary: string | null;
  lastError: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface SuperAgentOutboxRecord {
  id: string;
  profileId: string;
  ticketId: string | null;
  sinkId: string;
  idempotencyKey: string;
  approvalStatus: SuperAgentApprovalStatus;
  status: SuperAgentOutboxStatus;
  title: string;
  body: string;
  payloadJson: string;
  attempts: number;
  nextAttemptAt: number | null;
  receiptJson: string | null;
  lastError: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface SuperAgentProfileSnapshot {
  profile: SuperAgentProfileConfig;
  activeRouterThreadId: string | null;
  activeRouterBatches: number;
  openTicketCount: number;
  pendingApprovalCount: number;
  sourceStates: Record<string, { status: 'stopped' | 'running' | 'error'; lastError?: string | null; lastEventAt?: number | null }>;
}
