// Client-synthesized / retained item types produced by the Codex App host
// (app-server-host module 18161). The wire protocol in ./generated stays
// untouched; these shapes layer on top as a union extension.
import type { ThreadItem } from './generated/v2/ThreadItem.ts';

interface ClientItemBase extends Record<string, unknown> {
  id: string;
  type: string;
}

export interface SteeringUserMessageItem extends ClientItemBase {
  type: 'steeringUserMessage';
  input: unknown[];
  targetTurnId?: string | null;
  clientUserMessageId?: string | null;
  serverUserMessageId?: string | null;
  serverClientUserMessageId?: string | null;
  status?: 'pending' | 'accepted' | string;
}

export interface SteeredItem extends ClientItemBase { type: 'steered' }
export interface AutomaticApprovalReviewItem extends ClientItemBase { type: 'automaticApprovalReview'; status?: string }
export interface ForkedFromConversationItem extends ClientItemBase { type: 'forkedFromConversation' }
export interface ModelChangedItem extends ClientItemBase { type: 'modelChanged' }
export interface ModelReroutedItem extends ClientItemBase { type: 'modelRerouted'; fromModel: string; toModel: string; reason: string }
export interface PersonalityChangedItem extends ClientItemBase { type: 'personalityChanged' }
export interface RemoteTaskCreatedItem extends ClientItemBase { type: 'remoteTaskCreated' }
export type TodoStepStatus = 'pending' | 'in_progress' | 'inProgress' | 'completed';
export interface TodoListItem extends ClientItemBase {
  type: 'todo-list';
  explanation?: string | null;
  plan: Array<{ step: string; status: TodoStepStatus }>;
}
export interface PlanItem extends ClientItemBase { type: 'plan'; text: string }
export interface PlanImplementationItem extends ClientItemBase { type: 'planImplementation' }
export interface ErrorItem extends ClientItemBase { type: 'error'; message?: string; willRetry?: boolean }
export interface StrictReviewNoticeItem extends ClientItemBase { type: 'strictReviewNotice' }
export interface McpServerElicitationItem extends ClientItemBase { type: 'mcpServerElicitation' }
export interface UserInputResponseItem extends ClientItemBase {
  type: 'userInputResponse';
  completed?: boolean;
  requestId?: string | number;
  turnId?: string;
  questions?: Array<Record<string, unknown>>;
  answers?: Record<string, unknown>;
  questionsAndAnswers?: Array<Record<string, unknown>>;
}
export interface PermissionRequestItem extends ClientItemBase { type: 'permissionRequest' }
export interface WorktreeInitItem extends ClientItemBase { type: 'worktreeInit' }
export interface ContextCompactionItem extends ClientItemBase { type: 'contextCompaction'; completed?: boolean; source?: string }

export type ClientThreadItem =
  | ThreadItem
  | SteeringUserMessageItem
  | SteeredItem
  | AutomaticApprovalReviewItem
  | ForkedFromConversationItem
  | ModelChangedItem
  | ModelReroutedItem
  | PersonalityChangedItem
  | RemoteTaskCreatedItem
  | TodoListItem
  | PlanItem
  | PlanImplementationItem
  | ErrorItem
  | StrictReviewNoticeItem
  | McpServerElicitationItem
  | UserInputResponseItem
  | PermissionRequestItem
  | WorktreeInitItem
  | ContextCompactionItem;

/** Yard-compatible optional extensions layered over the wire protocol. */
export interface YardThreadExtension {
  attachedToThreadId?: string | null;
  projectId?: string | null;
  section?: { id: string; name: string; appearance?: { icon: string | null; color: string | null } | null } | null;
  recencyAt?: number | null;
  updatedAt?: number;
  createdAt?: number;
}

export interface YardTurnExtension {
  diff?: string;
  retryMessage?: string;
}
