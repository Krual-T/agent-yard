import type { RpcId, AppServerRpcMessage } from '@agent-yard/protocol';
import { record } from '@agent-yard/protocol';

/** Canonical event shape after the host transport envelope is removed. */
export type AppServerEventEnvelope =
  | { source: 'notification'; hostId?: string; method: string; params: Record<string, unknown>; seq?: number }
  | { source: 'request'; hostId?: string; id: RpcId; method: string; params: Record<string, unknown>; seq?: number };

function event(source: AppServerEventEnvelope['source'], value: Record<string, unknown>, hostId?: string): AppServerEventEnvelope | undefined {
  if (typeof value.method !== 'string' || !value.method) return;
  const id = typeof value.id === 'string' || typeof value.id === 'number' ? value.id : undefined;
  if (source === 'request' && id === undefined) return;
  return source === 'request'
    ? { source, ...(hostId === undefined ? {} : { hostId }), id: id!, method: value.method,
      params: record(value.params), ...(typeof value.seq === 'number' ? { seq: value.seq } : {}) }
    : { source, ...(hostId === undefined ? {} : { hostId }), method: value.method,
      params: record(value.params), ...(typeof value.seq === 'number' ? { seq: value.seq } : {}) };
}

/** Normalize a raw Codex socket event or Yard host envelope to App Server names. */
export function readAppServerEvent(value: unknown): AppServerEventEnvelope | undefined {
  const message = record(value);
  if (message.type === 'mcp-notification') return event('notification', message, typeof message.hostId === 'string' ? message.hostId : undefined);
  if (message.type === 'mcp-request') {
    const request = record(message.request);
    return event('request', { ...request, params: record(request.params) }, typeof message.hostId === 'string' ? message.hostId : undefined);
  }
  if (typeof message.method === 'string') return event(message.id === undefined ? 'notification' : 'request', message,
    typeof message.hostId === 'string' ? message.hostId : undefined);
  return;
}

export function appServerNotification(value: unknown) {
  const message = readAppServerEvent(value);
  return message?.source === 'notification' ? message : undefined;
}

export function appServerRequest(value: unknown) {
  const message = readAppServerEvent(value);
  return message?.source === 'request' ? message : undefined;
}

export function appServerRpcMessage(value: AppServerEventEnvelope): AppServerRpcMessage {
  return { ...(value.source === 'request' ? { id: value.id } : {}), method: value.method, params: value.params, seq: value.seq ?? 0 };
}
