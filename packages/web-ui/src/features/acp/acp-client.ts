import type {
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
  error?: string;
}

export type AcpStreamPayload =
  | { type: 'snapshot'; session: AcpSessionStateSnapshot }
  | { type: 'event'; sessionId: string; event: AcpTranscriptEvent }
  | { type: 'meta'; sessionId: string; running: boolean; currentModelId: string | null; currentModeId: string | null; title: string };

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

export async function createAcpSession(cwd?: string) {
  const { session } = await requestJson<{ session: AcpSessionStateSnapshot }>('/api/acp/sessions', {
    method: 'POST',
    body: JSON.stringify({ cwd }),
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

export function sendAcpPrompt(sessionId: string, text: string) {
  return requestJson<{ accepted: true }>(
    `/api/acp/sessions/${encodeURIComponent(sessionId)}/prompt`,
    { method: 'POST', body: JSON.stringify({ text }) },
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
