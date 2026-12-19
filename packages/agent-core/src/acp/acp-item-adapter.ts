import type { AppServerItem } from '@agent-yard/protocol';
import { displayItemEntries, type DisplayItemEntry } from '../conversation/turn-display-model.ts';
import type { AcpToolCallContent, AcpTranscriptEvent } from './acp-types.ts';

function mapToolStatus(status?: string): 'inProgress' | 'completed' | 'failed' {
  if (status === 'completed') return 'completed';
  if (status === 'failed' || status === 'error') return 'failed';
  return 'inProgress';
}

function mapTodoStatus(status?: string): 'pending' | 'in_progress' | 'completed' {
  if (status === 'completed') return 'completed';
  if (status === 'in_progress' || status === 'inProgress') return 'in_progress';
  return 'pending';
}

function extractToolText(content?: AcpToolCallContent[], rawOutput?: unknown): string {
  const parts: string[] = [];
  if (Array.isArray(content)) {
    for (const block of content) {
      if (typeof block.text === 'string' && block.text) parts.push(block.text);
      else if (typeof block.content?.text === 'string' && block.content.text) parts.push(block.content.text);
      else if (typeof block.path === 'string') parts.push(block.path);
    }
  }
  if (parts.length > 0) return parts.join('\n');
  if (typeof rawOutput === 'string') return rawOutput;
  if (rawOutput != null) {
    try { return JSON.stringify(rawOutput, null, 2); } catch { return String(rawOutput); }
  }
  return '';
}

/**
 * Pure adapter: convert an ordered stream of ACP transcript events into a minimal
 * subset of `AppServerItem` rows so Yard's existing `displayItemEntries` role/folding
 * pipeline (`bubble`, `commentary`/`final`, `work`, `keep`) works identically for
 * ACP agents without modifying Codex-specific rules.
 */
export function acpEventsToItems(events: readonly AcpTranscriptEvent[]): AppServerItem[] {
  const items: AppServerItem[] = [];
  const toolIndexById = new Map<string, number>();
  const permissionIndexById = new Map<string, number>();
  let planIndex = -1;
  let activeAgentMsgIndex = -1;
  let activeThoughtIndex = -1;
  let seq = 0;

  const closeActiveStreams = (ts?: number) => {
    if (activeAgentMsgIndex >= 0) {
      const msg = items[activeAgentMsgIndex];
      if (msg && msg.type === 'agentMessage' && msg.completedAtMs == null && ts != null) {
        items[activeAgentMsgIndex] = { ...msg, completedAtMs: ts };
      }
      activeAgentMsgIndex = -1;
    }
    activeThoughtIndex = -1;
  };

  for (const event of events) {
    switch (event.kind) {
      case 'user_message': {
        closeActiveStreams(event.timestampMs);
        planIndex = -1;
        items.push({
          id: event.id || `acp-user-${++seq}`,
          type: 'userMessage',
          content: [{ type: 'text', text: event.text }],
          ...(event.attachments?.length ? { acpAttachments: event.attachments } : {}),
        } as unknown as AppServerItem);
        break;
      }

      case 'agent_thought_chunk': {
        if (activeAgentMsgIndex >= 0) {
          closeActiveStreams(event.timestampMs);
        }
        if (activeThoughtIndex >= 0) {
          const prev = items[activeThoughtIndex] as AppServerItem & { summary?: string[]; content?: string[] };
          const nextText = (prev.content?.[0] ?? '') + event.text;
          items[activeThoughtIndex] = { ...prev, summary: [nextText], content: [nextText] };
        } else {
          activeThoughtIndex = items.length;
          items.push({
            id: `acp-thought-${++seq}`,
            type: 'reasoning',
            summary: [event.text],
            content: [event.text],
          } as AppServerItem);
        }
        break;
      }

      case 'agent_message_chunk': {
        activeThoughtIndex = -1;
        if (activeAgentMsgIndex >= 0) {
          const prev = items[activeAgentMsgIndex] as AppServerItem & { text?: string };
          items[activeAgentMsgIndex] = { ...prev, text: (prev.text ?? '') + event.text };
        } else {
          activeAgentMsgIndex = items.length;
          items.push({
            id: `acp-msg-${++seq}`,
            type: 'agentMessage',
            text: event.text,
          } as AppServerItem);
        }
        break;
      }

      case 'tool_call': {
        closeActiveStreams(event.timestampMs);
        const existingIdx = toolIndexById.get(event.toolCallId);
        const outputText = extractToolText(event.content, event.rawOutput);
        const item = {
          id: `acp-tool-${event.toolCallId}`,
          type: 'mcpToolCall',
          server: 'acp',
          tool: event.title,
          status: mapToolStatus(event.status),
          arguments: event.rawInput ?? {},
          result: outputText ? { content: [{ type: 'text', text: outputText }] } : null,
          error: event.status === 'failed' ? { message: outputText || 'Tool failed' } : null,
          acpToolKind: event.toolKind ?? 'other',
          acpLocations: event.locations ?? [],
        } as unknown as AppServerItem;
        if (existingIdx !== undefined) {
          items[existingIdx] = item;
        } else {
          toolIndexById.set(event.toolCallId, items.length);
          items.push(item);
        }
        break;
      }

      case 'tool_call_update': {
        const existingIdx = toolIndexById.get(event.toolCallId);
        if (existingIdx !== undefined) {
          const prev = items[existingIdx] as Record<string, unknown>;
          const outputText = extractToolText(event.content, event.rawOutput);
          const nextStatus = event.status ? mapToolStatus(event.status) : prev.status;
          items[existingIdx] = {
            ...prev,
            tool: event.title ?? prev.tool,
            status: nextStatus,
            arguments: event.rawInput !== undefined ? event.rawInput : prev.arguments,
            result: outputText ? { content: [{ type: 'text', text: outputText }] } : prev.result,
            error: nextStatus === 'failed' ? { message: outputText || 'Tool failed' } : prev.error,
            acpToolKind: event.toolKind ?? prev.acpToolKind,
            acpLocations: event.locations ?? prev.acpLocations,
          } as unknown as AppServerItem;
        } else {
          closeActiveStreams(event.timestampMs);
          const outputText = extractToolText(event.content, event.rawOutput);
          toolIndexById.set(event.toolCallId, items.length);
          items.push({
            id: `acp-tool-${event.toolCallId}`,
            type: 'mcpToolCall',
            server: 'acp',
            tool: event.title ?? 'Tool call',
            status: mapToolStatus(event.status),
            arguments: event.rawInput ?? {},
            result: outputText ? { content: [{ type: 'text', text: outputText }] } : null,
            error: event.status === 'failed' ? { message: outputText || 'Tool failed' } : null,
            acpToolKind: event.toolKind ?? 'other',
            acpLocations: event.locations ?? [],
          } as unknown as AppServerItem);
        }
        break;
      }

      case 'plan': {
        const planItem = {
          id: planIndex >= 0 ? items[planIndex]!.id : `acp-plan-${++seq}`,
          type: 'todo-list',
          plan: event.entries.map(e => ({ step: e.content, status: mapTodoStatus(e.status) })),
        } as unknown as AppServerItem;
        if (planIndex >= 0) {
          items[planIndex] = planItem;
        } else {
          planIndex = items.length;
          items.push(planItem);
        }
        break;
      }

      case 'permission_request': {
        closeActiveStreams(event.timestampMs);
        if (event.autoApproved) {
          items.push({
            id: `acp-perm-auto-${event.requestId}`,
            type: 'mcpToolCall',
            server: 'acp-auto',
            tool: `Auto-approved: ${event.title}`,
            status: 'completed',
            arguments: event.rawInput ?? {},
            result: event.resolvedLabel ? { content: [{ type: 'text', text: event.resolvedLabel }] } : null,
            error: null,
          } as unknown as AppServerItem);
          break;
        }
        const existingIdx = permissionIndexById.get(event.requestId);
        const permItem = {
          id: `acp-perm-${event.requestId}`,
          type: 'permissionRequest',
          requestId: event.requestId,
          toolCallId: event.toolCallId,
          title: event.title,
          toolKind: event.toolKind,
          rawInput: event.rawInput,
          options: event.options,
          resolvedOptionId: event.resolvedOptionId ?? null,
          resolvedLabel: event.resolvedLabel ?? null,
        } as unknown as AppServerItem;
        if (existingIdx !== undefined) {
          items[existingIdx] = permItem;
        } else {
          permissionIndexById.set(event.requestId, items.length);
          items.push(permItem);
        }
        break;
      }

      case 'error': {
        closeActiveStreams(event.timestampMs);
        items.push({
          id: event.id || `acp-error-${++seq}`,
          type: 'error',
          message: event.message,
        } as unknown as AppServerItem);
        break;
      }

      case 'turn_complete': {
        closeActiveStreams(event.timestampMs ?? Date.now());
        break;
      }
    }
  }

  return items;
}

export interface AcpDisplayRow {
  kind: 'entry' | 'work-section';
  key: string;
  entry?: DisplayItemEntry;
  workEntries?: DisplayItemEntry[];
}

/**
 * Run ACP events through Yard's existing `displayItemEntries` role/layout pipeline
 * and group contiguous `fold` rows into in-place `work-section` headers without
 * ever reordering raw rows.
 */
export function acpDisplayRows(events: readonly AcpTranscriptEvent[], options: { streaming?: boolean } = {}): AcpDisplayRow[] {
  const items = acpEventsToItems(events);
  const entries = displayItemEntries(items, { streaming: options.streaming });
  const rows: AcpDisplayRow[] = [];
  let currentWork: DisplayItemEntry[] = [];

  const flushWork = () => {
    if (currentWork.length === 0) return;
    rows.push({
      kind: 'work-section',
      key: `work-${currentWork[0]!.item.id}`,
      workEntries: currentWork,
    });
    currentWork = [];
  };

  for (const entry of entries) {
    if (entry.hidden) continue;
    if (entry.layout === 'fold') {
      currentWork.push(entry);
    } else {
      flushWork();
      rows.push({ kind: 'entry', key: entry.item.id, entry });
    }
  }
  flushWork();
  return rows;
}
