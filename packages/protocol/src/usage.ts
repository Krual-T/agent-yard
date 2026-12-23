/** Local Codex session tool-call and token-usage analytics. */
export type UsageTokenSource = 'logged' | 'context_delta' | 'estimated' | 'image';

export interface UsageCallRow {
  sessionId: string;
  date: string;
  hour: string;
  timestamp: string;
  callId: string;
  tool: string;
  nestedTools: string;
  workdir: string;
  cmd: string;
  argsSummary: string;
  primaryCommand: string;
  primarySignature: string;
  nCommands: number;
  origTokens: number;
  actualTokens: number;
  savedTokens: number;
  contextDeltaTokens: number | null;
  truncated: boolean;
  tokenSource: UsageTokenSource;
  outputChars: number;
  outputLines: number;
  images: number;
  imageTokens: number;
  model?: string;
  idlePoll?: boolean;
  yieldTimeMs?: number | null;
  readTargets?: string[];
  editedTargets?: string[];
  step?: number;
}

export interface UsageCommandRow {
  sessionId: string;
  date: string;
  hour: string;
  timestamp: string;
  callId: string;
  tool: string;
  workdir: string;
  command: string;
  subcommand: string;
  signature: string;
  flags: string;
  isPrimary: boolean;
  origTokens: number;
  actualTokens: number;
  savedTokens: number;
  truncated: boolean;
}

export interface UsageFlagRow {
  sessionId: string;
  date: string;
  hour: string;
  timestamp: string;
  callId: string;
  tool: string;
  workdir: string;
  command: string;
  subcommand: string;
  flag: string;
  commandFlag: string;
  isPrimary: boolean;
  origTokens: number;
  actualTokens: number;
  savedTokens: number;
  truncated: boolean;
}

export interface UsageContextPoint {
  timestamp: string;
  ordinal: number | null;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
  contextWindow: number | null;
  cachedRatio: number | null;
  inputDeltaTokens: number | null;
  compaction: boolean;
}

export interface UsageCostBreakdown {
  freshUsd: number;
  cachedUsd: number;
  outputUsd: number;
  estimatedCostUsd: number | null;
  freshShare: number;
  cachedShare: number;
  outputShare: number;
  longContextRequests: number;
  unpricedRequests: number;
}

export interface UsageHarnessStage {
  stage: 'S0' | 'S1' | 'S2' | 'S3+';
  unmodifiedRereadRatio: number;
  avgDeltaInputPerStep: number;
  idlePollRatio: number;
}

export interface UsageHarnessMetrics {
  cost: UsageCostBreakdown;
  effectiveActions: number;
  costPerActionUsd: number | null;
  requestsPerAction: number | null;
  avgDeltaInputPerStep: number;
  residualRatio: number;
  idlePollCount: number;
  idlePollRatio: number;
  idleShortWaitRatio: number;
  idlePollInputTokenShare: number;
  idlePollCostShare: number;
  truncationRate: number;
  readAfterTruncationRate: number;
  truncationBaselineDelta: number;
  sameTargetRereadRatio: number;
  unmodifiedRereadRatio: number;
  readPrecisionMedian: number;
  docTaxRatio: number;
  absWorkdirRatio: number;
  hasCdRatio: number;
  rgShare: number;
  depthDrift: Array<{ bucket: '1-15' | '16-50' | '51-150' | '151+'; absWorkdirRatio: number; hasCdRatio: number; rgShare: number }>;
  searchQuality: { empty: number; sweet: number; broad: number };
  batchingFactor: number;
  stages: UsageHarnessStage[];
  compactionAmnesiaRate: number;
  reasoningInflation: Array<{ bucket: '0-40k' | '40-80k' | '80-120k' | '120-160k' | '160-200k' | '200k+'; reasoningTokensMedian: number }>;
}

export interface UsageComparisonSegment {
  label: string;
  since: string | null;
  until: string | null;
  summary: UsageHarnessMetrics;
}

export interface UsageSessionSummary {
  id: string;
  title: string;
  projectLabel: string;
  path: string;
  archived: boolean;
  timestamp: string;
  cwd: string;
  calls: number;
  origTokens: number;
  actualTokens: number;
  savedTokens: number;
  truncated: number;
  compactions: number;
  contextWindow: number | null;
  peakInputTokens: number;
  tokenSources: Partial<Record<UsageTokenSource, number>>;
  models: string[];
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  cacheHitRatio: number;
  estimatedCostUsd: number | null;
  cost: UsageCostBreakdown;
  harness: UsageHarnessMetrics;
}

export interface UsageGroupRow {
  [field: string]: string | number;
  calls: number;
  callShare: number;
  actualTokens: number;
  tokenShare: number;
  origTokens: number;
  savedTokens: number;
  avgTokens: number;
  p50Tokens: number;
  p90Tokens: number;
  maxTokens: number;
  truncated: number;
}

export interface UsageSummary {
  sessions: number;
  matchedSessions: number;
  calls: number;
  origTokens: number;
  actualTokens: number;
  savedTokens: number;
  savedRatio: number;
  truncated: number;
  compactions: number;
  tokenSources: Record<string, number>;
  tokenSourceTokens: Record<string, number>;
  totalInputTokens: number;
  totalCachedInputTokens: number;
  totalOutputTokens: number;
  totalReasoningTokens: number;
  cacheHitRatio: number;
  estimatedCostUsd: number | null;
  cost: UsageCostBreakdown;
  harness: UsageHarnessMetrics;
}

export interface UsageProjectRow {
  path: string;
  label: string;
  sessions: number;
  calls: number;
  actualTokens: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  cacheHitRatio: number;
  compactions: number;
}

export interface UsageDailyRow {
  date: string;
  sessions: number;
  calls: number;
  actualTokens: number;
  origTokens: number;
  savedTokens: number;
  truncated: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
}

export interface UsageModelRow {
  model: string;
  requests: number;
  sessions: number;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  cacheHitRatio: number;
  tokenShare: number;
  estimatedCostUsd: number | null;
  cost: UsageCostBreakdown;
}

export interface UsageReport {
  summary: UsageSummary;
  tools: UsageGroupRow[];
  shellCommands: UsageGroupRow[];
  parameterGroups: UsageGroupRow[];
  flags: UsageGroupRow[];
  workdirs: UsageGroupRow[];
  nonShellGroups: UsageGroupRow[];
  sessions: UsageSessionSummary[];
  topCalls: UsageCallRow[];
  context: UsageContextPoint[];
  contextSessionId: string | null;
  projects: UsageProjectRow[];
  daily: UsageDailyRow[];
  models: UsageModelRow[];
  harness: UsageHarnessMetrics;
  comparisons: UsageComparisonSegment[];
}

export type UsageTable = 'calls' | 'commands' | 'flags';

export interface UsageQueryResult {
  table: UsageTable;
  groupBy: string[];
  rows: UsageGroupRow[];
  totalRows: number;
}

export interface UsageSessionDetail {
  session: UsageSessionSummary;
  calls: UsageCallRow[];
  commands: UsageCommandRow[];
  context: UsageContextPoint[];
}
