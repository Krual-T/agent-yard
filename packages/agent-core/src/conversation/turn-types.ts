import type { AppServerTurn } from '@agent-yard/protocol';

export type PlanStepStatus = 'pending' | 'inProgress' | 'completed';
export type TodoStepStatus = 'pending' | 'in_progress' | 'completed';
export type PlanStep = { step: string; status: PlanStepStatus };
export type TurnPlan = { explanation: string | null; steps: readonly PlanStep[] };
export type HookEntry = { kind: 'error' | 'warning' | 'stop' | 'feedback'; text: string };
export type HookRun = {
  id: string; eventName: string; source: string; status: 'running' | 'completed' | 'failed' | 'blocked' | 'stopped';
  statusMessage: string | null; completedAt: number | null; entries: readonly HookEntry[];
};
export type ObservedHookRun = { id: string; run: HookRun };
export type WorkspaceTurn = AppServerTurn & {
  diff?: string; retryMessage?: string; plan?: TurnPlan; planResolved?: boolean; planMode?: boolean; hookRuns?: readonly ObservedHookRun[];
  /** Admission hooks can finish before the backend allocates a turn. */
  hookAdmission?: true;
  /** A blocked admission precedes the next actual turn, across summary reads. */
  hookAdmissionBeforeTurnId?: string;
  /** First non-prompt item observed for this turn (ms), like the App's work timer. */
  firstTurnWorkItemStartedAtMs?: number | null;
  /** Start of the terminal assistant answer (ms); live Work ends here. */
  finalAssistantStartedAtMs?: number | null;
  /** The user stopped this turn from this client, so the App shows You stopped. */
  interruptedByThisClient?: true;
};

/** The App Server emits plan statuses in snake_case; the Yard state model
 * keeps the historical camelCase value internally. Normalize at the boundary
 * so both the live plan and the rendered todo-list agree. */
export function planStatusFromTodo(status: unknown): PlanStepStatus | undefined {
  if (status === 'in_progress' || status === 'inProgress') return 'inProgress';
  if (status === 'pending' || status === 'completed') return status;
  return undefined;
}

export function todoStatusFromPlan(status: PlanStepStatus): TodoStepStatus {
  return status === 'inProgress' ? 'in_progress' : status;
}
