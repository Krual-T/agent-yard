import type { Recurrence } from './automation-recurrence-types.ts';
export interface Automation extends Recurrence {
  id: string; kind: 'cron'; name: string; prompt: string; status: 'ACTIVE' | 'PAUSED' | 'DELETED';
  target: { type: 'project'; projectId: string } | { type: 'projectless' };
  hostId: string; cwds: string[]; executionEnvironment: 'local'; localEnvironmentConfigPath: null;
  pluginTemplateId: string | null; autoArchive: false; notificationPolicy: 'failed_runs_only' | null;
  model: string | null; reasoningEffort: string | null; harness?: string | null; mode?: string | null;
  createdAt: number; updatedAt: number; nextRunAt: number | null; lastRunAt: number | null;
}
export interface AutomationRun {
  id: string; automationId: string; automationName: string; hostId: string;
  scheduledAt: number | null; status: 'starting' | 'running' | 'waiting' | 'uncertain' | 'completed' | 'failed' | 'released';
  threadId: string | null; turnId: string | null; sourceCwd: string | null;
  createdAt: number; updatedAt: number; readAt: number | null; archived: boolean;
  error: string | null; summary: string | null;
  engine?: 'codex' | 'acp'; harness?: string | null;
}
