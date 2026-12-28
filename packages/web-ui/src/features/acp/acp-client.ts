import type {
  AcpQuestionRequest,
  AcpToolCallUpdateEvent,
  AcpCommandInfo,
  AcpConfigOption,
  AcpContextUsage,
  AcpFileSearchItem,
  AcpFollowUpMode,
  AcpHarnessSummary,
  AcpModeOption,
  AcpModelOption,
  AcpPermissionPolicy,
  AcpPromptAttachment,
  AcpQueuedPrompt,
  AcpScheduleInfo,
  AcpSessionInfo,
  AcpSessionMetaSnapshot,
  AcpSessionStateSnapshot,
  AcpSessionViewSnapshot,
  AcpTranscriptEvent,
  AcpUserMessageEvent,
} from '@agent-yard/agent-core';
import { DEFAULT_ACP_HARNESS_ID } from '@agent-yard/agent-core';
import type { AppServerItem } from '@agent-yard/protocol';

export interface AcpHarnessesResponse {
  defaultHarnessId: string;
  defaultCwd?: string;
  harnesses: AcpHarnessSummary[];
}

export interface AcpStatusResponse {
  harnessId?: string;
  harnessLabel?: string;
  defaultHarnessId?: string;
  harnesses?: AcpHarnessSummary[];
  available: boolean;
  running: boolean;
  bin: string;
  defaultCwd: string;
  projectRoots?: string[];
  agentInfo: { name?: string; version?: string } | null;
  models?: AcpModelOption[];
  defaultModelId?: string | null;
  modes?: AcpModeOption[];
  defaultModeId?: string | null;
  configOptions?: AcpConfigOption[];
  commands?: AcpCommandInfo[];
  defaultPermissionPolicy?: AcpPermissionPolicy;
  error?: string;
}

export interface CreateAcpSessionPayload {
  harnessId?: string;
  cwd?: string;
  modelId?: string;
  thoughtLevel?: string;
  modeId?: string;
  permissionPolicy?: AcpPermissionPolicy;
  planMode?: boolean;
  prompt?: string;
  attachments?: AcpPromptAttachment[];
  title?: string;
  projectId?: string | null;
}

export type AcpStreamPayload =
  | { type: 'snapshot'; session: AcpSessionStateSnapshot; eventSeq?: number }
  | { type: 'event'; sessionId: string; seq?: number; event: AcpTranscriptEvent }
  | { type: 'reload'; sessionId: string; updatedAt?: string; externalRunning?: boolean }
  | {
    type: 'meta';
    pendingQuestion?: AcpQuestionRequest | null;
    sessionId: string;
    running: boolean;
    externalRunning?: boolean;
    currentModelId: string | null;
    currentModeId: string | null;
    title: string;
    permissionPolicy: AcpPermissionPolicy;
    planMode: boolean;
    configOptions: AcpConfigOption[];
    commands: AcpCommandInfo[];
    usage: AcpContextUsage | null;
    queuedPrompts?: AcpQueuedPrompt[];
    queuePaused?: boolean;
    schedules?: AcpScheduleInfo[];
  };

export function formatAcpHarnessLabel(harnessId?: string | null): string {
  const id = harnessId?.trim() || DEFAULT_ACP_HARNESS_ID;
  if (id === 'claude-code') return 'Claude Code';
  if (id === 'gemini-cli') return 'Gemini CLI';
  if (id === 'opencode') return 'OpenCode';
  return id
    .split(/[-_]+/)
    .filter(Boolean)
    .map(part => part[0]!.toUpperCase() + part.slice(1))
    .join(' ');
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${response.status})`);
  }
  return data as T;
}

export function fetchAcpHarnesses() {
  return requestJson<AcpHarnessesResponse>('/api/acp/harnesses');
}

export function fetchAcpStatus(harnessId?: string) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  return requestJson<AcpStatusResponse>(`/api/acp/status${query}`);
}

export function fetchAcpSessions(cwd?: string, harnessId?: string) {
  const params = new URLSearchParams();
  if (cwd) params.set('cwd', cwd);
  if (harnessId) params.set('harnessId', harnessId);
  const query = params.toString() ? `?${params.toString()}` : '';
  return requestJson<{ sessions: AcpSessionInfo[]; warning?: string }>(`/api/acp/sessions${query}`);
}

export function searchAcpFiles(cwd: string, query: string, limit = 25, signal?: AbortSignal) {
  const params = new URLSearchParams({ cwd, query, limit: String(limit) });
  return requestJson<{ cwd: string; files: AcpFileSearchItem[] }>(`/api/acp/files?${params.toString()}`, { signal });
}

export async function createAcpSession(input: CreateAcpSessionPayload | string = {}) {
  const body = typeof input === 'string' ? { cwd: input } : input;
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>('/api/acp/sessions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return session;
}

export async function loadAcpSession(
  sessionId: string,
  cwd?: string,
  harnessId?: string,
  options?: { refresh?: boolean },
) {
  const query = options?.refresh ? '?refresh=1' : '';
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/load${query}`,
    {
      method: 'POST',
      body: JSON.stringify({
        cwd,
        ...(harnessId ? { harnessId } : {}),
        ...(options?.refresh ? { refresh: true } : {}),
      }),
    },
  );
  return session;
}

export async function loadAcpSessionView(
  sessionId: string,
  cwd?: string,
  harnessId?: string,
  options?: { refresh?: boolean },
) {
  const params = new URLSearchParams({ view: 'summary' });
  if (options?.refresh) params.set('refresh', '1');
  const { session } = await requestJson<{ session: AcpSessionViewSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/load?${params.toString()}`,
    {
      method: 'POST',
      body: JSON.stringify({
        cwd,
        ...(harnessId ? { harnessId } : {}),
        view: 'summary',
        ...(options?.refresh ? { refresh: true } : {}),
      }),
    },
  );
  return session;
}

export async function fetchAcpSessionMeta(sessionId: string, harnessId?: string) {
  const params = new URLSearchParams({ view: 'meta' });
  if (harnessId) params.set('harnessId', harnessId);
  const { meta } = await requestJson<{ meta: AcpSessionMetaSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}?${params.toString()}`,
  );
  return meta;
}

export async function forkAcpSession(
  sessionId: string,
  options?: {
    cwd?: string;
    harnessId?: string;
    title?: string;
    projectId?: string | null;
    sidechat?: boolean;
    modelId?: string;
    thoughtLevel?: string;
    permissionPolicy?: AcpPermissionPolicy;
    planMode?: boolean;
  },
) {
  const { session } = await requestJson<{ session: AcpSessionInfo }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/fork`,
    {
      method: 'POST',
      body: JSON.stringify({
        ...(options?.cwd ? { cwd: options.cwd } : {}),
        ...(options?.harnessId ? { harnessId: options.harnessId } : {}),
        ...(options?.title ? { title: options.title } : {}),
        ...(options?.projectId !== undefined ? { projectId: options.projectId } : {}),
        ...(options?.sidechat ? { sidechat: true } : {}),
        ...(options?.modelId ? { modelId: options.modelId } : {}),
        ...(options?.thoughtLevel ? { thoughtLevel: options.thoughtLevel } : {}),
        ...(options?.permissionPolicy ? { permissionPolicy: options.permissionPolicy } : {}),
        ...(options?.planMode !== undefined ? { planMode: options.planMode } : {}),
      }),
    },
  );
  return session;
}

export async function fetchAcpSidechats(parentSessionId: string, harnessId?: string) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  const { sessions } = await requestJson<{ sessions: AcpSessionInfo[] }>(
    `/api/acp/sessions/${encodeURIComponent(parentSessionId)}/sidechats${query}`,
  );
  return sessions;
}

export async function setAcpSessionReadState(sessionId: string, unread: boolean, harnessId?: string) {
  const { session } = await requestJson<{ session: AcpSessionInfo }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/read`,
    {
      method: 'POST',
      body: JSON.stringify({ unread, ...(harnessId ? { harnessId } : {}) }),
    },
  );
  return session;
}

export function markAllAcpSessionsRead(options?: { sessionIds?: readonly string[]; harnessId?: string }) {
  return requestJson<{ updated: number; sessionIds: string[] }>(
    '/api/acp/sessions/read-all',
    {
      method: 'POST',
      body: JSON.stringify({
        ...(options?.sessionIds !== undefined ? { sessionIds: [...options.sessionIds] } : {}),
        ...(options?.harnessId ? { harnessId: options.harnessId } : {}),
      }),
    },
  );
}

export function deleteAcpSession(sessionId: string, harnessId?: string) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  return requestJson<{ deleted: true; sessionId: string }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}${query}`,
    { method: 'DELETE' },
  );
}

export async function fetchAcpTurnItems(sessionId: string, turnId: string, harnessId?: string) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  const { items } = await requestJson<{ turnId: string; items: AppServerItem[] }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/turns/${encodeURIComponent(turnId)}/items${query}`,
  );
  return items;
}

export function answerAcpQuestion(
  sessionId: string, toolCallId: string,
  answers: Record<string, string[] | { answers: string[] }>, harnessId?: string,
) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  return requestJson<{
    accepted: true;
    delivery: 'answered';
    toolCallId: string;
    answerText: string;
    questionEvent?: AcpToolCallUpdateEvent;
    eventSeq?: number;
  }>(`/api/acp/sessions/${encodeURIComponent(sessionId)}/question${query}`, {
    method: 'POST', body: JSON.stringify({ toolCallId, answers }),
  });
}

export function sendAcpPrompt(
  sessionId: string,
  text: string,
  attachments?: AcpPromptAttachment[],
  mode?: AcpFollowUpMode,
  harnessId?: string,
) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  return requestJson<{
    accepted: true;
    delivery?: 'sent' | 'steered' | 'queued' | 'answered';
    queueId?: string;
    userEvent?: AcpUserMessageEvent;
    questionEvent?: AcpToolCallUpdateEvent;
    eventSeq?: number;
  }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/prompt${query}`,
    {
      method: 'POST',
      body: JSON.stringify({
        text,
        ...(attachments?.length ? { attachments } : {}),
        ...(mode ? { mode } : {}),
      }),
    },
  );
}

export function deleteAcpQueuedPrompt(sessionId: string, itemId: string, harnessId?: string) {
  const query = harnessId ? `?harnessId=${encodeURIComponent(harnessId)}` : '';
  return requestJson<{ deleted: boolean; item?: AcpQueuedPrompt }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/queue/${encodeURIComponent(itemId)}${query}`,
    { method: 'DELETE' },
  );
}

export function reorderAcpQueuedPrompts(sessionId: string, ids: readonly string[]) {
  return requestJson<{ queuedPrompts: AcpQueuedPrompt[] }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/queue/reorder`,
    { method: 'POST', body: JSON.stringify({ ids }) },
  );
}

export function sendAcpQueuedPrompt(sessionId: string, itemId: string) {
  return requestJson<{ accepted: true; delivery?: 'sent' | 'steered' | 'queued' | 'answered' }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/queue/${encodeURIComponent(itemId)}/send`,
    { method: 'POST', body: '{}' },
  );
}

export function cancelAcpTurn(sessionId: string) {
  return requestJson<{ cancelled: true }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/cancel`,
    { method: 'POST', body: '{}' },
  );
}

export async function setAcpModel(sessionId: string, modelId: string, harnessId?: string) {
  const query = harnessId ? `&harnessId=${encodeURIComponent(harnessId)}` : '';
  const { meta } = await requestJson<{ meta: AcpSessionMetaSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/model?view=meta${query}`,
    { method: 'POST', body: JSON.stringify({ modelId }) },
  );
  return meta;
}

export async function setAcpMode(sessionId: string, modeId: string, harnessId?: string) {
  const query = harnessId ? `&harnessId=${encodeURIComponent(harnessId)}` : '';
  const { meta } = await requestJson<{ meta: AcpSessionMetaSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/mode?view=meta${query}`,
    { method: 'POST', body: JSON.stringify({ modeId }) },
  );
  return meta;
}

export async function setAcpConfigOption(sessionId: string, configId: string, value: string, harnessId?: string) {
  const query = harnessId ? `&harnessId=${encodeURIComponent(harnessId)}` : '';
  const { meta } = await requestJson<{ meta: AcpSessionMetaSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/config?view=meta${query}`,
    { method: 'POST', body: JSON.stringify({ configId, value }) },
  );
  return meta;
}

export async function setAcpPermissionPolicy(sessionId: string, policy: AcpPermissionPolicy, harnessId?: string) {
  const query = harnessId ? `&harnessId=${encodeURIComponent(harnessId)}` : '';
  const { meta } = await requestJson<{ meta: AcpSessionMetaSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/permission-policy?view=meta${query}`,
    { method: 'POST', body: JSON.stringify({ policy }) },
  );
  return meta;
}

export async function setAcpPlanMode(sessionId: string, enabled: boolean, harnessId?: string) {
  const query = harnessId ? `&harnessId=${encodeURIComponent(harnessId)}` : '';
  const { meta } = await requestJson<{ meta: AcpSessionMetaSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/plan?view=meta${query}`,
    { method: 'POST', body: JSON.stringify({ enabled }) },
  );
  return meta;
}

export async function renameAcpSession(sessionId: string, title: string) {
  const { session } = await requestJson<{ session: AcpSessionInfo }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/title`,
    { method: 'POST', body: JSON.stringify({ title }) },
  );
  return session;
}

export async function setAcpSessionPinned(sessionId: string, pinned: boolean) {
  const { session } = await requestJson<{ session: AcpSessionInfo }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/pin`,
    { method: 'POST', body: JSON.stringify({ pinned }) },
  );
  return session;
}

export async function setAcpSessionArchived(sessionId: string, archived: boolean, stop = false) {
  const { session } = await requestJson<{ session: AcpSessionInfo }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/archive`,
    { method: 'POST', body: JSON.stringify({ archived, stop }) },
  );
  return session;
}

export async function setAcpSessionProject(sessionId: string, projectId: string | null) {
  const { session } = await requestJson<{ session: AcpSessionInfo }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/project`,
    { method: 'POST', body: JSON.stringify({ projectId }) },
  );
  return session;
}

export function respondAcpPermission(sessionId: string, requestId: string, optionId: string | null) {
  return requestJson<{ resolved: true }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/permission`,
    { method: 'POST', body: JSON.stringify({ requestId, optionId }) },
  );
}

export function subscribeAcpSession(
  sessionId: string,
  onPayload: (payload: AcpStreamPayload) => void,
  onError?: () => void,
  harnessId?: string,
  options?: { skipInitialSnapshot?: boolean; onReconnect?: () => void },
): () => void {
  const params = new URLSearchParams();
  if (harnessId) params.set('harnessId', harnessId);
  if (options?.skipInitialSnapshot) params.set('snapshot', 'none');
  const query = params.toString() ? `?${params.toString()}` : '';
  const source = new EventSource(`/api/acp/sessions/${encodeURIComponent(sessionId)}/events${query}`);
  let hadError = false;
  source.onopen = () => {
    if (hadError) {
      hadError = false;
      options?.onReconnect?.();
    }
  };
  source.onmessage = event => {
    try {
      onPayload(JSON.parse(event.data) as AcpStreamPayload);
    } catch {
      // ignore malformed SSE frame
    }
  };
  source.onerror = () => {
    hadError = true;
    onError?.();
  };
  return () => source.close();
}
