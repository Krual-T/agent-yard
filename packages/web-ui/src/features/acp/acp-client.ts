import type {
  AcpCommandInfo,
  AcpConfigOption,
  AcpContextUsage,
  AcpModeOption,
  AcpModelOption,
  AcpPermissionPolicy,
  AcpPromptAttachment,
  AcpSessionInfo,
  AcpSessionStateSnapshot,
  AcpTranscriptEvent,
} from '@agent-yard/agent-core';

export interface AcpStatusResponse {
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
  error?: string;
}

export interface CreateAcpSessionPayload {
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
  | { type: 'snapshot'; session: AcpSessionStateSnapshot }
  | { type: 'event'; sessionId: string; event: AcpTranscriptEvent }
  | {
    type: 'meta';
    sessionId: string;
    running: boolean;
    currentModelId: string | null;
    currentModeId: string | null;
    title: string;
    permissionPolicy: AcpPermissionPolicy;
    planMode: boolean;
    configOptions: AcpConfigOption[];
    commands: AcpCommandInfo[];
    usage: AcpContextUsage | null;
  };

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

export function fetchAcpStatus() {
  return requestJson<AcpStatusResponse>('/api/acp/status');
}

export function fetchAcpSessions(cwd?: string) {
  const query = cwd ? `?cwd=${encodeURIComponent(cwd)}` : '';
  return requestJson<{ sessions: AcpSessionInfo[]; warning?: string }>(`/api/acp/sessions${query}`);
}

export async function createAcpSession(input: CreateAcpSessionPayload | string = {}) {
  const body = typeof input === 'string' ? { cwd: input } : input;
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>('/api/acp/sessions', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return session;
}

export async function loadAcpSession(sessionId: string, cwd?: string) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/load`,
    { method: 'POST', body: JSON.stringify({ cwd }) },
  );
  return session;
}

export function sendAcpPrompt(sessionId: string, text: string, attachments?: AcpPromptAttachment[]) {
  return requestJson<{ accepted: true }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/prompt`,
    { method: 'POST', body: JSON.stringify({ text, ...(attachments?.length ? { attachments } : {}) }) },
  );
}

export function cancelAcpTurn(sessionId: string) {
  return requestJson<{ cancelled: true }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/cancel`,
    { method: 'POST', body: '{}' },
  );
}

export async function setAcpModel(sessionId: string, modelId: string) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/model`,
    { method: 'POST', body: JSON.stringify({ modelId }) },
  );
  return session;
}

export async function setAcpMode(sessionId: string, modeId: string) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/mode`,
    { method: 'POST', body: JSON.stringify({ modeId }) },
  );
  return session;
}

export async function setAcpConfigOption(sessionId: string, configId: string, value: string) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/config`,
    { method: 'POST', body: JSON.stringify({ configId, value }) },
  );
  return session;
}

export async function setAcpPermissionPolicy(sessionId: string, policy: AcpPermissionPolicy) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/permission-policy`,
    { method: 'POST', body: JSON.stringify({ policy }) },
  );
  return session;
}

export async function setAcpPlanMode(sessionId: string, enabled: boolean) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/plan`,
    { method: 'POST', body: JSON.stringify({ enabled }) },
  );
  return session;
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
): () => void {
  const source = new EventSource(`/api/acp/sessions/${encodeURIComponent(sessionId)}/events`);
  source.onmessage = event => {
    try {
      onPayload(JSON.parse(event.data) as AcpStreamPayload);
    } catch {
      // ignore malformed SSE frame
    }
  };
  if (onError) source.onerror = () => onError();
  return () => source.close();
}
