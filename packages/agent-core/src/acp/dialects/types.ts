import type { AppServerItem } from '@agent-yard/protocol';
import type { PlanStepStatus, TurnPlan } from '../../conversation/turn-types.ts';
import type { AcpToolCallContent } from '../acp-types.ts';

export interface AcpDialectToolContext {
  toolCallId: string;
  title: string;
  toolKind?: string;
  status?: string;
  rawInput?: unknown;
  rawOutput?: unknown;
  content?: AcpToolCallContent[];
  locations?: Array<{ path: string; line?: number }>;
  startedAtMs?: number;
  completedAtMs?: number;
  cwd?: string;
}

export interface AcpDialectTranslation {
  handled: boolean;
  item: AppServerItem | null;
  plan?: TurnPlan;
}

export interface AcpDialect {
  id: string;
  translateToolCall(context: AcpDialectToolContext): AcpDialectTranslation;
  mapPlanStepStatus?(status?: string): PlanStepStatus;
}
