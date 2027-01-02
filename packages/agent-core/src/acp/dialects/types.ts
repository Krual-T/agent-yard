import type { AppServerItem } from '@agent-yard/protocol';
import type { PlanStepStatus, TurnPlan } from '../../conversation/turn-types.ts';
import type { AcpQuestionRequest, AcpScheduleInfo, AcpSubagentInfo, AcpToolCallContent } from '../acp-types.ts';

export interface AcpDialectToolContext {
  toolCallId: string;
  toolName?: string;
  title: string;
  toolKind?: string;
  status?: string;
  rawInput?: unknown;
  rawArgs?: unknown;
  rawOutput?: unknown;
  content?: AcpToolCallContent[];
  locations?: Array<{ path: string; line?: number }>;
  meta?: Record<string, unknown>;
  startedAtMs?: number;
  completedAtMs?: number;
  cwd?: string;
  /** True when another tool call or later turn occurred after this tool call. */
  hasSubsequentActivity?: boolean;
}

export interface AcpSessionLinkTarget {
  engine: 'acp';
  id: string;
  harnessId: string;
}

export interface AcpArtifactInfo {
  path: string;
  name: string;
  summary?: string;
  requestFeedback?: boolean;
  userFacing: boolean;
}

export interface AcpDialectTranslation {
  handled: boolean;
  item: AppServerItem | null;
  plan?: TurnPlan;
}

export type AcpSummaryToolDisposition =
  | { kind: 'fold' }
  | { kind: 'reasoning'; hasText: boolean }
  | { kind: 'plan'; plan: TurnPlan }
  | { kind: 'schedule'; schedule: AcpScheduleInfo }
  | { kind: 'keep' };

export interface AcpDialectCommandDisplay {
  command: string;
  summary?: string;
}

export interface AcpDialectIcon {
  readonly id: string;
  readonly viewBox: string;
  readonly paths: readonly string[];
}

export interface AcpDialect {
  extractQuestionRequest?(context: AcpDialectToolContext): AcpQuestionRequest | null;
  isQuestionFallbackMessage?(text: string, request: AcpQuestionRequest): boolean;
  formatQuestionAnswers?(request: AcpQuestionRequest, answers: Readonly<Record<string, readonly string[]>>): string;
  id: string;
  aliases?: readonly string[];
  icon?: AcpDialectIcon;
  builtinSlashCommands?: readonly string[];
  translateToolCall(context: AcpDialectToolContext): AcpDialectTranslation;
  classifySummaryTool?(context: AcpDialectToolContext): AcpSummaryToolDisposition | null;
  normalizeExecuteOutput?(rawText: string, exitCode: number | null): { output: string; exitCode: number | null };
  extractCommandDisplay?(context: AcpDialectToolContext): AcpDialectCommandDisplay | null;
  extractSubagent?(context: AcpDialectToolContext): AcpSubagentInfo | null;
  extractSchedule?(context: AcpDialectToolContext): AcpScheduleInfo | null;
  parseSessionLink?(href: string): AcpSessionLinkTarget | null;
  extractArtifact?(context: AcpDialectToolContext): AcpArtifactInfo | null;
  isManualCompactionPrompt?(text: string): boolean;
  mapPlanStepStatus?(status?: string): PlanStepStatus;
}
