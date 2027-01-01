import {existsSync} from 'node:fs';
import { chmod, rename, rm, stat } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import { createServer, type Socket } from 'node:net';
import { resolve } from 'node:path';
import { acpEventsToItems, displayItemEntries, isDisplayReadableReply } from '@agent-yard/agent-core';
import { errorMessage, isRecord, type AppServerItem, type AppServerRpcMessage, type AppServerThread, type AppServerTurn, type RpcId, type ThreadLineageRef } from '@agent-yard/protocol';
import type { CodexConnection } from '../codex/codex.ts';
import { preparePrivateSocket } from '../codex/private-socket.ts';
import { AcpHarnessRegistry } from '../features/acp/acp-registry.ts';
import type { AcpMcpServerSpec, AcpService } from '../features/acp/acp-service.ts';
import { matchProjectForCwd, type LocalProjectRoot } from '../features/acp/acp-store.ts';
import { ThreadLineageStore } from '../features/sidebar/thread-lineage-store.ts';

const MAX_LINE_BYTES = 8 * 1024 * 1024;
const DEFAULT_WAIT_TIMEOUT_MS = 120_000;
const MAX_WAIT_TIMEOUT_MS = 600_000;
const DEFAULT_READ_CHARS = 8_000;
const MAX_READ_CHARS = 32_000;

export type YardEngine = 'codex' | 'acp';

export interface YardMcpProject {
  projectId: string;
  projectKind: 'local' | 'remote';
  label: string;
  path: string;
  hostId: string;
  hostDisplayName: string | null;
}

export interface YardMcpCaller {
  engine?: YardEngine | 'external';
  threadId?: string;
  hostId?: string;
  superagentToken?: string;
}

export interface YardMcpHostOptions {
  idleThreadTtlMs?: number;
  superagent?: import('../features/superagent/index.ts').SuperAgentService;
  socketPath: string;
  stdioEntryPath: string;
  defaultWorkspace: string;
  acp: AcpHarnessRegistry | AcpService;
  listProjects(): Promise<YardMcpProject[]>;
  localProjectRoots(): LocalProjectRoot[];
  hostIds(): string[];
  connectionFor(hostId: string): Promise<CodexConnection>;
  projectIdForStart?(project: YardMcpProject, hostId: string): Promise<string | null>;
  configFor(hostId: string, cwd: string): Promise<Record<string, unknown>> | Record<string, unknown>;
  setMembership(threadId: string, hostId: string, project: YardMcpProject | null, cwd: string, startedThread?: AppServerThread): Promise<void>;
  setCodexPinned?(threadId: string, hostId: string, pinned: boolean): Promise<void>;
  localHttpUrl?: string;
  lineageStore?: ThreadLineageStore;
  onLineageChanged?: () => void | Promise<void>;
  isKnownAcpThread?: (threadId: string) => boolean;
  onUnattributedCreate?: (child: ThreadLineageRef) => void;
}

export interface ResolvedHarness {
  engine: YardEngine;
  harness: string;
  harnessId?: string;
}

export function normalizeHarnessInput(rawHarness: unknown, defaultAcpHarness = 'antigravity'): ResolvedHarness | null {
  if (typeof rawHarness !== 'string' || !rawHarness.trim()) return null;
  const token = rawHarness.trim();
  const lower = token.toLowerCase();
  if (lower === 'codex') return { engine: 'codex', harness: 'codex' };
  if (lower === 'agy' || lower === 'antigravity') return { engine: 'acp', harness: 'antigravity', harnessId: 'antigravity' };
  if (lower === 'acp') return { engine: 'acp', harness: defaultAcpHarness, harnessId: defaultAcpHarness };
  return { engine: 'acp', harness: token, harnessId: token };
}

export interface YardMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
}

const READ_ONLY_ANNOTATIONS = { readOnlyHint: true, destructiveHint: false } as const;

function superAgentTools(): YardMcpToolDefinition[] {
  const str = { type: 'string' }, integer = { type: 'integer' };
  const threadKeys = { type: 'array', items: { type: 'object', properties: { sourceId: str, threadKey: str }, required: ['sourceId', 'threadKey'] } };
  const ids = { type: 'array', items: str };
  const tool = (name: string, description: string, properties: Record<string, unknown>, required: string[]) => ({
    name: 'superagent_' + name, description, inputSchema: { type: 'object', properties, required, additionalProperties: false },
  });
  return [
    tool('open_ticket', 'Router: delegate to an isolated worker and subscribe it to source threads.', {
      profileId: str, title: str, workerPrompt: str, cwd: str, hostId: str, model: str, reasoningEffort: str, threadKeys,
      resourceIds: ids, sourceTriggerIds: ids, mandateMode: { enum: ['observe', 'confirm', 'auto'] },
    }, ['profileId', 'title', 'workerPrompt']),
    tool('route_to_ticket', 'Router: queue a message for an active ticket.', {
      profileId: str, ticketId: str, message: str, threadKeys, urgent: { type: 'boolean' },
    }, ['profileId', 'ticketId', 'message']),
    tool('report_ticket', 'Worker: report status, request a governed delivery or escalate to the router.', {
      profileId: str, ticketId: str, outcome: { enum: ['ready', 'waiting_human', 'done', 'out_of_scope'] },
      summary: str, escalateToRouter: str, outbound: { type: 'object', properties: {
        sinkId: str, idempotencyKey: str, title: str, body: str, payload: {},
      }, required: ['sinkId', 'idempotencyKey', 'title', 'body'] },
    }, ['profileId', 'ticketId', 'outcome', 'summary']),
    tool('read_resource', 'Read a slice of a spilled Super-Agent resource.', {
      resourceId: str, offset: integer, maxChars: integer,
    }, ['resourceId']),
  ];
}

export const YARD_MCP_TOOLS: readonly YardMcpToolDefinition[] = [
  {
    name: 'yard_list_projects',
    description: 'List local and connected remote projects owned by Agent Yard along with available harnesses.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'yard_list_threads',
    description: 'List Agent Yard conversations with project identity, recency, turn counts, and live activity.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string' },
        harness: { type: 'string' },
        limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Maximum threads to return (default: 20).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'yard_create_thread',
    description: 'Create a visible Agent Yard conversation on a selected harness and start its first turn.',
    inputSchema: {
      type: 'object',
      properties: {
        harness: { type: 'string' },
        projectId: { type: 'string' },
        cwd: { type: 'string' },
        prompt: { type: 'string' },
        title: { type: 'string' },
        model: { type: 'string' },
        mode: { type: 'string' },
        thinking: { type: 'string' },
        parentThreadId: {
          type: 'string',
          description: 'Optional parent conversation/session ID that spawned this worker (for example Antigravity Conversation ID), used to group worker threads under the parent in Agent Yard.',
        },
        parentHarness: { type: 'string' },
        parentHostId: { type: 'string' },
        wait: { type: 'boolean' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: MAX_WAIT_TIMEOUT_MS },
      },
      required: ['harness', 'prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_send_message',
    description: 'Send a follow-up prompt to an existing Agent Yard conversation.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        prompt: { type: 'string' },
        harness: { type: 'string' },
        hostId: { type: 'string' },
        model: { type: 'string' },
        thinking: { type: 'string' },
        wait: { type: 'boolean' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: MAX_WAIT_TIMEOUT_MS },
      },
      required: ['threadId', 'prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_wait_threads',
    description: 'Wait concurrently for Agent Yard threads to finish or enter permission approval.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        targets: {
          type: 'array', minItems: 1, maxItems: 16,
          items: {
            type: 'object',
            properties: { threadId: { type: 'string' }, harness: { type: 'string' }, hostId: { type: 'string' } },
            required: ['threadId'], additionalProperties: false,
          },
        },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: MAX_WAIT_TIMEOUT_MS },
      },
      required: ['targets'], additionalProperties: false,
    },
  },
  {
    name: 'yard_read_thread',
    description: 'Read a bounded, self-describing transcript view from an Agent Yard conversation.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        harness: { type: 'string' },
        hostId: { type: 'string' },
        turnLimit: { type: 'integer', minimum: 1, maximum: 20, description: 'Number of recent turns to return (default: 2).' },
        view: { type: 'string', enum: ['compact', 'assistant_only', 'full'], description: 'Transcript view (default: compact).' },
        maxUserChars: { type: 'integer', minimum: 1, description: 'User prompt cap in compact view (default: 500).' },
        maxChars: { type: 'integer', minimum: 500, maximum: MAX_READ_CHARS, description: 'Maximum transcript text characters (default: 8000).' },
        includeToolTrace: { type: 'boolean', description: 'Include concise tool call trace (default: false).' },
      },
      required: ['threadId'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_manage_thread',
    description: 'Manage an Agent Yard conversation sidebar state across Codex and ACP harnesses.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        action: { type: 'string', enum: ['rename', 'pin', 'unpin', 'archive', 'unarchive'] },
        title: { type: 'string' },
        harness: { type: 'string' },
        hostId: { type: 'string' },
      },
      required: ['threadId', 'action'], additionalProperties: false,
    },
  },
];

function threadRoute(engine: YardEngine, hostId: string, threadId: string) {
  return engine === 'acp'
    ? '/acp/' + encodeURIComponent(threadId)
    : '/' + encodeURIComponent(hostId) + '/' + encodeURIComponent(threadId);
}

function lineageKey(engine: YardEngine, hostId: string, threadId: string) {
  return `${engine}:${hostId}:${threadId}`;
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
}

function extractPromptText(item: AppServerItem): string {
  const content = (item as { content?: unknown }).content;
  if (!Array.isArray(content)) return '';
  return content.flatMap(part => {
    const obj = isRecord(part) ? part : {};
    return obj.type === 'text' && typeof obj.text === 'string' ? [obj.text] : [];
  }).join('\n').trim();
}

type PendingPermission = { tool: string; summary: string };
type LiveState = { elapsedSec: number; lastActivity: string; pendingPermission?: PendingPermission };
type ToolTrace = { tool: string; target?: string; ok?: boolean; durationMs?: number };
type RawTurnSummary = { user: string | null; assistant: string | null; toolTrace?: ToolTrace[]; errors?: string[] };
type ReadView = 'compact' | 'assistant_only' | 'full';

function summarizeTurnItems(items: readonly AppServerItem[], turnStatus: string | undefined, includeToolTrace: boolean): RawTurnSummary {
  const entries = displayItemEntries(items, { turnStatus });
  const prompts: string[] = [];
  const replies: string[] = [];
  const toolTrace: ToolTrace[] = [];
  const errors: string[] = [];

  for (const entry of entries) {
    const raw = entry.item as unknown as Record<string, unknown>;
    if (entry.item.type === 'userMessage') {
      const text = extractPromptText(entry.item);
      if (text) prompts.push(text);
    } else if (isDisplayReadableReply(entry) && entry.displayText.trim()) {
      replies.push(entry.displayText.trim());
    } else if (raw.type === 'error' && typeof raw.message === 'string') {
      errors.push(raw.message);
    } else if (includeToolTrace && (entry.item.type === 'mcpToolCall' || entry.item.type === 'commandExecution')) {
      const tool = typeof raw.tool === 'string' ? raw.tool : entry.item.type;
      const status = typeof raw.status === 'string' ? raw.status : undefined;
      const trace: ToolTrace = {
        tool,
        ...(typeof raw.target === 'string' ? { target: raw.target } : typeof raw.command === 'string' ? { target: raw.command } : {}),
        ...(status === 'completed' || status === 'succeeded' || status === 'success' ? { ok: true } : status === 'failed' || status === 'error' ? { ok: false } : {}),
        ...(typeof raw.durationMs === 'number' && Number.isFinite(raw.durationMs) ? { durationMs: raw.durationMs } : {}),
      };
      toolTrace.push(trace);
    }
  }

  return {
    user: prompts.join('\n\n') || null,
    assistant: replies.at(-1) ?? null,
    ...(includeToolTrace && toolTrace.length ? { toolTrace } : {}),
    ...(errors.length ? { errors } : {}),
  };
}

function isNonEmptyTurn(turn: RawTurnSummary): boolean {
  return Boolean(turn.user?.trim() || turn.assistant?.trim());
}

function takeText(value: string | null, budget: number): { value?: string; truncated: boolean } {
  if (!value) return { truncated: false };
  if (value.length <= budget) return { value, truncated: false };
  if (budget <= 14) return { value: value.slice(0, budget), truncated: true };
  return { value: value.slice(0, budget - 14) + '… [truncated]', truncated: true };
}

function formatReadTurns(
  turns: Array<{ summary: RawTurnSummary; turnIndex: number }>,
  view: ReadView,
  maxUserChars: number,
  maxChars: number,
): { turns: Array<Record<string, unknown>>; truncated: boolean } {
  let remaining = maxChars;
  let truncated = false;
  const output: Array<Record<string, unknown>> = [];

  for (let index = turns.length - 1; index >= 0 && remaining > 0; index--) {
    const source = turns[index]!;
    const row: Record<string, unknown> = { turnIndex: source.turnIndex };
    const assistant = takeText(source.summary.assistant, remaining);
    if (assistant.value !== undefined) {
      row.assistant = assistant.value;
      remaining -= assistant.value.length;
      if (assistant.truncated) { row.assistantTruncated = true; truncated = true; }
    }

    if (view !== 'assistant_only' && remaining > 0) {
      const userBudget = view === 'compact' ? Math.min(maxUserChars, remaining) : remaining;
      const user = takeText(source.summary.user, userBudget);
      if (user.value !== undefined) {
        row.user = user.value;
        remaining -= user.value.length;
        if (user.truncated) { row.userTruncated = true; truncated = true; }
      }
    }

    if (source.summary.toolTrace) row.toolTrace = source.summary.toolTrace;
    if (Object.keys(row).length > 1) output.unshift(row);
    if (remaining <= 0 && index > 0) truncated = true;
  }

  if (output.length < turns.length) truncated = true;
  return { turns: output, truncated };
}

function splitAcpItemsIntoTurns(items: readonly AppServerItem[]): AppServerItem[][] {
  const turns: AppServerItem[][] = [];
  let current: AppServerItem[] = [];
  for (const item of items) {
    if (item.type === 'userMessage' && current.length > 0) {
      turns.push(current);
      current = [];
    }
    current.push(item);
  }
  if (current.length > 0) turns.push(current);
  return turns;
}

function ageLabel(updatedAt: number, now = Date.now()): string {
  const seconds = Math.max(0, Math.floor(now / 1000) - updatedAt);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function isoTimestamp(seconds: number): string {
  return new Date(seconds * 1000).toISOString();
}

function elapsedSeconds(startedAtMs: number | undefined, now = Date.now()): number {
  return startedAtMs === undefined ? 0 : Math.max(0, Math.floor((now - startedAtMs) / 1000));
}

function summarizePermission(raw: unknown, fallback: string): PendingPermission {
  const obj = isRecord(raw) ? raw : {};
  const tool = typeof obj.toolKind === 'string' && obj.toolKind ? obj.toolKind : typeof obj.title === 'string' && obj.title ? obj.title : 'permission';
  const summary = typeof obj.title === 'string' && obj.title ? obj.title : fallback;
  return { tool, summary };
}

function summarizeAssistant(reply: string | null | undefined): { assistantSummary?: string; assistantSummaryTruncated?: boolean } {
  if (!reply) return {};
  if (reply.length <= 600) return { assistantSummary: reply };
  return { assistantSummary: reply.slice(0, 586) + '… [truncated]', assistantSummaryTruncated: true };
}

function lastActivityFromItems(items: readonly AppServerItem[], now = Date.now()): string {
  const item = items.at(-1);
  if (!item) return 'No activity recorded';
  const raw = item as unknown as Record<string, unknown>;
  const label = typeof raw.command === 'string' ? `bash: ${raw.command}`
    : typeof raw.tool === 'string' ? raw.tool
      : item.type === 'agentMessage' ? 'assistant message' : item.type;
  const timestamp = typeof raw.timestampMs === 'number' ? raw.timestampMs : undefined;
  return `${label} (${elapsedSeconds(timestamp, now)}s ago)`;
}

function lastActivityFromAcpEvents(events: readonly unknown[], now = Date.now()): string {
  const event = events.at(-1);
  if (!isRecord(event)) return 'No activity recorded';
  const label = typeof event.title === 'string' && event.title ? event.title
    : event.kind === 'tool_call_update' || event.kind === 'tool_call' ? String(event.toolKind ?? 'tool')
      : event.kind === 'agent_message_chunk' ? 'assistant message' : String(event.kind ?? 'activity');
  const timestamp = typeof event.timestampMs === 'number' ? event.timestampMs : undefined;
  return `${label} (${elapsedSeconds(timestamp, now)}s ago)`;
}

function codexStatusOf(thread: AppServerThread): 'idle' | 'running' | 'awaiting_permission' | 'error' {
  if (thread.status.type === 'systemError') return 'error';
  if (thread.status.type !== 'active') return 'idle';
  const flags = Array.isArray(thread.status.activeFlags) ? thread.status.activeFlags : [];
  if (flags.some(flag => /approval|input/i.test(String(flag)))) return 'awaiting_permission';
  return 'running';
}

export interface YardMcpCodexConfigOptions {
  localHttpUrl?: string;
  configured?: unknown;
}

export function yardMcpCodexConfig(stdioEntryPath: string, socketPath: string, options?: YardMcpCodexConfigOptions) {
  const localHttpUrl = options?.localHttpUrl?.trim();
  const configured = isRecord(options?.configured) ? options.configured : undefined;
  const configuredHasCommand = typeof configured?.command === 'string' && configured.command.trim().length > 0;
  const configuredHasUrl = typeof configured?.url === 'string' && configured.url.trim().length > 0;
  if (localHttpUrl && !configuredHasCommand) {
    return {
      'mcp_servers.yard': {
        url: localHttpUrl,
        http_headers: { 'X-Yard-Caller-Engine': 'codex' },
        enabled: true,
        default_tools_approval_mode: 'approve',
      },
    };
  }
  if (!localHttpUrl && configuredHasUrl && !configuredHasCommand) {
    return {
      'mcp_servers.yard': {
        http_headers: { 'X-Yard-Caller-Engine': 'codex' },
        enabled: true,
        default_tools_approval_mode: 'approve',
      },
    };
  }
  const entry = resolve(stdioEntryPath);
  return {
    'mcp_servers.yard': {
      command: process.execPath,
      args: [entry],
      env: { YARD_MCP_SOCKET: resolve(socketPath), YARD_CALLER_ENGINE: 'codex' },
      enabled: true,
      default_tools_approval_mode: 'approve',
    },
  };
}

export async function createYardMcpHost(options: YardMcpHostOptions) {
  const socketPath = resolve(options.socketPath);
  const stdioEntryPath = resolve(options.stdioEntryPath);
  const stableEntry = stdioEntryPath.replace(/\/releases\/[^/]+\/\.local\//, '/current/.local/');
  await preparePrivateSocket(socketPath, 'Yard MCP');

  const lineageStore = options.lineageStore ?? new ThreadLineageStore();
  const clients = new Set<Socket>();
  let closing = false;
  let closePromise: Promise<void> | undefined;

  const idleThreadTtlMs = options.idleThreadTtlMs ?? 5 * 60_000;
  const managed = new Set<string>();
  const waiters = new Map<string, number>();
  const idleTimers = new Map<string, NodeJS.Timeout>();

  // All headless services share the tool connection, including when a caller waits on another service's thread.
  const deferred = new Map<string, () => Promise<unknown>>();
  function deferUnload(hostId: string, threadId: string, unload: () => Promise<unknown>) {
    const key = lineageKey('codex', hostId, threadId);
    if (!waiters.has(key)) return false;
    deferred.set(key, unload);
    return true;
  }

  async function flushDeferred(hostId: string, threadId: string) {
    const key = lineageKey('codex', hostId, threadId);
    const unload = deferred.get(key);
    if (!unload || waiters.has(key)) return;
    try {
      const connection = await options.connectionFor(hostId);
      const { thread } = await connection.request('thread/read', { threadId, includeTurns: false });
      if (deferred.get(key) !== unload || waiters.has(key) || thread.status.type === 'active') return;
      deferred.delete(key);
      managed.delete(key);
      await unload();
    } catch {
      if (deferred.get(key) === unload) deferred.delete(key);
    }
  }

  function cancelIdle(key: string) {
    clearTimeout(idleTimers.get(key));
    idleTimers.delete(key);
  }

  function scheduleIdle(hostId: string, threadId: string) {
    const key = lineageKey('codex', hostId, threadId);
    if (closing || idleThreadTtlMs <= 0 || !managed.has(key) || waiters.has(key)) return;
    cancelIdle(key);
    // Keep the timer identity through the read: a new turn or waiter invalidates an in-flight probe.
    const timer = setTimeout(async () => {
      try {
        const connection = await options.connectionFor(hostId);
        if (idleTimers.get(key) !== timer) return;
        const { thread } = await connection.request('thread/read', { threadId, includeTurns: false });
        if (idleTimers.get(key) !== timer || thread.status.type !== 'idle') return;
        managed.delete(key);
        await connection.request('thread/unsubscribe', { threadId }, { mutating: true });
      } catch { /* cleanup is best effort */ }
      finally {
        if (idleTimers.get(key) === timer) idleTimers.delete(key);
      }
    }, idleThreadTtlMs);
    timer.unref();
    idleTimers.set(key, timer);
  }

  function observe(hostId: string, message: { method?: string; params?: unknown }) {
    if (closing || !isRecord(message.params)) return;
    const { threadId, status } = message.params;
    if (typeof threadId !== 'string') return;
    const key = lineageKey('codex', hostId, threadId);
    if (!managed.has(key) && !deferred.has(key)) return;
    const state = message.method === 'thread/status/changed' && isRecord(status) ? status.type : undefined;
    if (message.method === 'turn/started' || state === 'active') cancelIdle(key);
    if (message.method === 'turn/completed' || state === 'idle') {
      if (deferred.has(key)) void flushDeferred(hostId, threadId);
      else scheduleIdle(hostId, threadId);
    }
  }

  async function startCodexTurn(hostId: string, connection: CodexConnection, params: Record<string, unknown> & { threadId: string }) {
    const key = lineageKey('codex', hostId, params.threadId);
    cancelIdle(key);
    if (idleThreadTtlMs > 0) managed.add(key);
    try {
      const { turn } = await connection.request<{ turn?: AppServerTurn }>('turn/start', params, { mutating: true });
      if (turn?.status && turn.status !== 'inProgress') scheduleIdle(hostId, params.threadId);
    } catch (error) {
      scheduleIdle(hostId, params.threadId);
      throw error;
    }
  }

  function assertNotCycle(caller: YardMcpCaller | undefined, targetEngine: YardEngine, targetHostId: string, targetThreadId: string) {
    if (!caller?.threadId || (caller.engine !== 'codex' && caller.engine !== 'acp')) return;
    const source: ThreadLineageRef = { engine: caller.engine, hostId: caller.hostId || 'local', id: caller.threadId };
    const target: ThreadLineageRef = { engine: targetEngine, hostId: targetHostId, id: targetThreadId };
    if (lineageStore.lineageNodeKey(source) === lineageStore.lineageNodeKey(target)) {
      throw new Error('Cannot target the calling thread (self-call guard).');
    }
    if (lineageStore.hasAncestor(source, target)) throw new Error('Cannot target an ancestor thread (cycle guard).');
  }

  function explicitParent(args: Record<string, unknown>, caller: YardMcpCaller | undefined): ThreadLineageRef | undefined {
    const explicitId = typeof args.parentThreadId === 'string' ? args.parentThreadId.trim() : '';
    if (explicitId) {
      const explicitHarness = typeof args.parentHarness === 'string' && args.parentHarness.trim()
        ? normalizeHarnessInput(args.parentHarness, defaultAcpHarnessId())
        : undefined;
      const inferredAcp = findAcpHarnessForSession(explicitId) !== null
        || options.isKnownAcpThread?.(explicitId) === true
        || caller?.engine === 'acp';
      const resolved = explicitHarness ?? (inferredAcp
        ? { engine: 'acp' as const, harness: defaultAcpHarnessId(), harnessId: defaultAcpHarnessId() }
        : { engine: 'codex' as const, harness: 'codex' });
      return {
        id: explicitId,
        engine: resolved.engine,
        hostId: resolved.engine === 'acp'
          ? 'local'
          : (typeof args.parentHostId === 'string' && args.parentHostId.trim() ? args.parentHostId.trim() : 'local'),
      };
    }
    if (!caller?.threadId || (caller.engine !== 'codex' && caller.engine !== 'acp')) return undefined;
    return { id: caller.threadId, engine: caller.engine, hostId: caller.hostId || 'local' };
  }

  async function recordLineage(parent: ThreadLineageRef | undefined, childEngine: YardEngine, childHostId: string, childThreadId: string) {
    if (!parent) return;
    const child: ThreadLineageRef = { engine: childEngine, hostId: childHostId, id: childThreadId };
    if (lineageStore.lineageNodeKey(child) === lineageStore.lineageNodeKey(parent)) {
      throw new Error('Lineage cycle detected');
    }
    lineageStore.link(child, parent);
    await lineageStore.flush();
    await options.onLineageChanged?.();
  }

  function defaultAcpHarnessId(): string {
    return options.acp instanceof AcpHarnessRegistry ? options.acp.defaultHarnessId : options.acp.harnessId;
  }

  function findAcpHarnessForSession(sessionId: string): string | null {
    if (options.acp instanceof AcpHarnessRegistry) {
      return options.acp.findSessionHarnessId(sessionId);
    }
    if (options.acp.getSession(sessionId) || options.acp.hasSession(sessionId)) {
      return options.acp.harnessId;
    }
    return null;
  }

  function resolveTargetHarness(threadId: string, rawHarness: unknown): ResolvedHarness {
    const explicit = normalizeHarnessInput(rawHarness, defaultAcpHarnessId());
    if (explicit) return explicit;
    const acpId = findAcpHarnessForSession(threadId);
    if (acpId) return { engine: 'acp', harness: acpId, harnessId: acpId };
    return { engine: 'codex', harness: 'codex' };
  }

  function acpService(harnessId?: string): AcpService {
    return options.acp instanceof AcpHarnessRegistry ? options.acp.get(harnessId) : options.acp;
  }

  function acpServiceForSession(sessionId: string, hintHarnessId?: string): AcpService {
    return options.acp instanceof AcpHarnessRegistry ? options.acp.serviceForSession(sessionId, hintHarnessId) : options.acp;
  }

  function acpLive(snapshot: { events: readonly unknown[]; running: boolean; pendingPermissions: readonly unknown[] }) {
    const status = snapshot.pendingPermissions.length > 0 ? 'awaiting_permission' : snapshot.running ? 'running' : 'idle';
    if (status !== 'running' && status !== 'awaiting_permission') return undefined;
    let lastComplete = -1;
    for (let index = snapshot.events.length - 1; index >= 0; index -= 1) {
      const event = snapshot.events[index];
      if (isRecord(event) && event.kind === 'turn_complete') {
        lastComplete = index;
        break;
      }
    }
    const activeEvents = snapshot.events.slice(lastComplete + 1);
    const startedAt = activeEvents.find(event => isRecord(event) && typeof event.timestampMs === 'number');
    return {
      elapsedSec: elapsedSeconds(isRecord(startedAt) && typeof startedAt.timestampMs === 'number' ? startedAt.timestampMs : undefined),
      lastActivity: lastActivityFromAcpEvents(snapshot.events),
      ...(snapshot.pendingPermissions[0] ? { pendingPermission: summarizePermission(snapshot.pendingPermissions[0], 'Permission approval requested') } : {}),
    };
  }

  function codexPendingPermission(thread: AppServerThread): PendingPermission | undefined {
    if (codexStatusOf(thread) !== 'awaiting_permission') return undefined;
    const flags = thread.status.type === 'active' && Array.isArray(thread.status.activeFlags) ? thread.status.activeFlags : [];
    return { tool: 'approval', summary: flags.join(', ') || 'Permission approval requested' };
  }

  function codexLive(thread: AppServerThread) {
    const status = codexStatusOf(thread);
    if (status !== 'running' && status !== 'awaiting_permission') return undefined;
    const currentTurn = thread.turns.at(-1);
    return {
      elapsedSec: elapsedSeconds(currentTurn?.startedAt ? currentTurn.startedAt * 1000 : undefined),
      lastActivity: lastActivityFromItems(currentTurn?.items ?? []),
      ...(codexPendingPermission(thread) ? { pendingPermission: codexPendingPermission(thread) } : {}),
    };
  }

  async function readAcpThread(sessionId: string, turnLimit: number, view: ReadView, maxUserChars: number, maxChars: number, includeToolTrace: boolean, hintHarnessId?: string) {
    const service = acpServiceForSession(sessionId, hintHarnessId);
    let snapshot = service.getSession(sessionId);
    if (!snapshot || service.isSessionStale(sessionId)) {
      snapshot = await service.loadSession(sessionId, undefined, { refresh: Boolean(snapshot) });
    }
    const items = acpEventsToItems(snapshot.events, { cwd: snapshot.cwd, harnessId: snapshot.harnessId ?? service.harnessId });
    const summaries = splitAcpItemsIntoTurns(items)
      .map((turnItems, index, turns) => summarizeTurnItems(turnItems, snapshot.running && index === turns.length - 1 ? 'inProgress' : 'completed', includeToolTrace))
      .filter(isNonEmptyTurn);
    const allTurns = summaries.map((summary, index) => ({ turnIndex: index + 1, summary }));
    const selected = allTurns.slice(-turnLimit);
    const formatted = formatReadTurns(selected, view, maxUserChars, maxChars);
    const status = snapshot.pendingPermissions.length > 0
      ? 'awaiting_permission'
      : snapshot.running ? 'running'
      : snapshot.events.at(-1)?.kind === 'error' ? 'error' : 'idle';
    const live = acpLive(snapshot);
    const harness = snapshot.harnessId ?? service.harnessId;
    return {
      harness,
      hostId: 'local',
      threadId: sessionId,
      title: snapshot.title,
      cwd: snapshot.cwd,
      route: threadRoute('acp', 'local', sessionId),
      status,
      ...(live ? { live } : {}),
      totalTurns: allTurns.length,
      returnedRange: formatted.turns.length ? [formatted.turns[0]!.turnIndex as number, formatted.turns.at(-1)!.turnIndex as number] : null,
      truncated: formatted.truncated || allTurns.length > selected.length,
      turns: formatted.turns,
    };
  }

  async function readCodexThread(threadId: string, hostId: string, turnLimit: number, view: ReadView, maxUserChars: number, maxChars: number, includeToolTrace: boolean) {
    const connection = await options.connectionFor(hostId);
    const { thread } = await connection.request<{ thread: AppServerThread }>('thread/read', { threadId, includeTurns: true }, { timeoutMs: 20_000 });
    const summaries = (Array.isArray(thread.turns) ? thread.turns : [])
      .map(turn => summarizeTurnItems(turn.items ?? [], turn.status, includeToolTrace))
      .filter(isNonEmptyTurn);
    const allTurns = summaries.map((summary, index) => ({ turnIndex: index + 1, summary }));
    const selected = allTurns.slice(-turnLimit);
    const formatted = formatReadTurns(selected, view, maxUserChars, maxChars);
    const status = codexStatusOf(thread);
    const live = codexLive(thread);
    return {
      harness: 'codex',
      hostId,
      threadId: thread.id,
      title: thread.name?.trim() || thread.id,
      cwd: thread.cwd,
      route: threadRoute('codex', hostId, thread.id),
      status,
      ...(live ? { live } : {}),
      totalTurns: allTurns.length,
      returnedRange: formatted.turns.length ? [formatted.turns[0]!.turnIndex as number, formatted.turns.at(-1)!.turnIndex as number] : null,
      truncated: formatted.truncated || allTurns.length > selected.length,
      turns: formatted.turns,
    };
  }

  interface WaitTarget { engine: YardEngine; harness: string; threadId: string; hostId: string; harnessId?: string }
  interface WaitTargetResult {
    harness: string;
    hostId: string;
    threadId: string;
    route: string;
    status: 'completed' | 'running' | 'awaiting_permission' | 'error';
    assistantSummary?: string;
    assistantSummaryTruncated?: boolean;
    error?: string | null;
    pendingPermission?: PendingPermission;
  }

  async function inspectAcpTarget(target: WaitTarget): Promise<WaitTargetResult> {
    const route = threadRoute('acp', 'local', target.threadId);
    const service = acpServiceForSession(target.threadId, target.harnessId);
    let snapshot = service.getSession(target.threadId);
    if (!snapshot) snapshot = await service.loadSession(target.threadId);
    const harness = snapshot.harnessId ?? service.harnessId;
    if (snapshot.pendingPermissions.length > 0) {
      return {
        harness, hostId: 'local', threadId: target.threadId, route, status: 'awaiting_permission',
        pendingPermission: summarizePermission(snapshot.pendingPermissions[0], 'Permission approval requested'),
      };
    }
    if (snapshot.running) {
      return { harness, hostId: 'local', threadId: target.threadId, route, status: 'running' };
    }
    const items = acpEventsToItems(snapshot.events, { cwd: snapshot.cwd, harnessId: snapshot.harnessId ?? service.harnessId });
    const lastTurn = splitAcpItemsIntoTurns(items).at(-1) ?? [];
    const summary = summarizeTurnItems(lastTurn, 'completed', false);
    const lastEvent = snapshot.events.at(-1);
    const error = lastEvent?.kind === 'error' ? lastEvent.message : summary.errors?.at(-1) ?? null;
    return {
      harness, hostId: 'local', threadId: target.threadId, route,
      status: error ? 'error' : 'completed',
      ...summarizeAssistant(summary.assistant),
      ...(error ? { error } : {}),
    };
  }

  async function inspectCodexTarget(target: WaitTarget): Promise<WaitTargetResult> {
    const route = threadRoute('codex', target.hostId, target.threadId);
    const connection = await options.connectionFor(target.hostId);
    const { thread } = await connection.request<{ thread: AppServerThread }>(
      'thread/read', { threadId: target.threadId, includeTurns: true }, { timeoutMs: 15_000 },
    );
    const status = codexStatusOf(thread);
    if (status === 'awaiting_permission') {
      return {
        harness: 'codex', hostId: target.hostId, threadId: target.threadId, route, status,
        ...(codexPendingPermission(thread) ? { pendingPermission: codexPendingPermission(thread) } : {}),
      };
    }
    if (status === 'running') {
      return { harness: 'codex', hostId: target.hostId, threadId: target.threadId, route, status: 'running' };
    }
    const lastTurn = thread.turns.at(-1);
    const summary = lastTurn ? summarizeTurnItems(lastTurn.items ?? [], lastTurn.status, false) : { assistant: null, errors: undefined };
    const turnErr = lastTurn?.status === 'failed' && isRecord(lastTurn.error) && typeof lastTurn.error.message === 'string'
      ? lastTurn.error.message : null;
    const error = status === 'error' ? (turnErr ?? 'Codex thread encountered a system error.') : turnErr;
    return {
      harness: 'codex', hostId: target.hostId, threadId: target.threadId, route,
      status: error ? 'error' : 'completed',
      ...summarizeAssistant(summary.assistant),
      ...(error ? { error } : {}),
    };
  }

  async function waitTargets(targets: WaitTarget[], timeoutMs: number, signal: AbortSignal) {
    const results = new Map<string, WaitTargetResult>();
    const cleanups: Array<() => void> = [];
    let resolved = false;
    let finish!: (timedOut: boolean) => void;
    const done = new Promise<boolean>(r => { finish = r; });

    const targetKey = (t: WaitTarget) => lineageKey(t.engine, t.hostId, t.threadId);
    for (const target of targets) {
      if (target.engine !== 'codex') continue;
      const key = targetKey(target);
      cancelIdle(key);
      waiters.set(key, (waiters.get(key) ?? 0) + 1);
      cleanups.push(() => {
        const remaining = (waiters.get(key) ?? 1) - 1;
        if (remaining) { waiters.set(key, remaining); return; }
        waiters.delete(key);
        if (deferred.has(key)) { void flushDeferred(target.hostId, target.threadId); return; }
        const status = results.get(key)?.status;
        if (status && status !== 'running' && status !== 'awaiting_permission') scheduleIdle(target.hostId, target.threadId);
      });
    }
    const maybeFinish = () => {
      if (resolved) return;
      const values = [...results.values()];
      if (values.some(v => v.status === 'awaiting_permission')) {
        resolved = true;
        finish(false);
        return;
      }
      if (values.length === targets.length && values.every(v => v.status !== 'running')) {
        resolved = true;
        finish(false);
      }
    };

    const refreshOne = async (target: WaitTarget) => {
      if (resolved || signal.aborted) return;
      try {
        const res = target.engine === 'acp'
          ? await inspectAcpTarget(target)
          : await inspectCodexTarget(target);
        results.set(targetKey(target), res);
        maybeFinish();
      } catch (err) {
        results.set(targetKey(target), {
          harness: target.harness,
          hostId: target.hostId,
          threadId: target.threadId,
          route: threadRoute(target.engine, target.hostId, target.threadId),
          status: 'error',
          error: errorMessage(err),
        });
        maybeFinish();
      }
    };

    const onAbort = () => {
      if (!resolved) { resolved = true; finish(true); }
    };
    signal.addEventListener('abort', onAbort, { once: true });
    cleanups.push(() => signal.removeEventListener('abort', onAbort));

    const timer = setTimeout(() => {
      if (!resolved) { resolved = true; finish(true); }
    }, timeoutMs);
    cleanups.push(() => clearTimeout(timer));

    try {
      await Promise.all(targets.map(refreshOne));
      if (!resolved) {
        const codexTargets = targets.filter(t => t.engine === 'codex');
        const acpTargets = targets.filter(t => t.engine === 'acp');

        for (const target of acpTargets) {
          const service = acpServiceForSession(target.threadId, target.harnessId);
          const unsub = service.subscribe(target.threadId, payload => {
            if (payload.type === 'meta' && (!payload.running || payload.pendingQuestion)) void refreshOne(target);
            else if (payload.type === 'event' && (payload.event.kind === 'permission_request' || payload.event.kind === 'turn_complete' || payload.event.kind === 'error')) {
              void refreshOne(target);
            }
          });
          cleanups.push(unsub);
        }

        const codexHostIds = [...new Set(codexTargets.map(t => t.hostId))];
        for (const hostId of codexHostIds) {
          try {
            const conn = await options.connectionFor(hostId);
            const onMsg = (msg: AppServerRpcMessage) => {
              const params = isRecord(msg.params) ? msg.params : {};
              const tid = typeof params.threadId === 'string' ? params.threadId : undefined;
              if (!tid) return;
              const match = codexTargets.find(t => t.hostId === hostId && t.threadId === tid);
              if (!match) return;
              if (msg.method === 'turn/completed' || msg.method === 'thread/status/changed'
                || /(?:requestApproval|requestUserInput|requestPermissions)$/.test(msg.method ?? '')) {
                void refreshOne(match);
              }
            };
            conn.on('message', onMsg);
            cleanups.push(() => conn.off('message', onMsg));
          } catch { /* connection error already captured by refreshOne */ }
        }

        if (codexTargets.length > 0) {
          const poll = setInterval(() => {
            for (const target of codexTargets) {
              if (results.get(targetKey(target))?.status === 'running') void refreshOne(target);
            }
          }, 1500);
          poll.unref();
          cleanups.push(() => clearInterval(poll));
        }
      }

      const timedOut = await done;
      const ordered = targets.map(t => results.get(targetKey(t)) ?? {
        harness: t.harness,
        hostId: t.hostId,
        threadId: t.threadId,
        route: threadRoute(t.engine, t.hostId, t.threadId),
        status: 'running' as const,
      });
      const awaiting = ordered.filter(r => r.status === 'awaiting_permission');
      return {
        timedOut,
        ...(awaiting.length > 0 ? {
          actionRequired: true,
          notice: 'One or more threads are waiting for user permission approval in Agent Yard. Direct the user to the thread route(s) below.',
        } : {}),
        results: ordered,
      };
    } finally {
      for (const cleanup of cleanups) {
        try { cleanup(); } catch { /* ignore cleanup errors */ }
      }
    }
  }

  function dispatchWaitResult(base: { harness: string; hostId: string; threadId: string; title: string; cwd: string; route: string }, result: WaitTargetResult) {
    return {
      ...base,
      status: result.status,
      ...(result.assistantSummary ? { assistantSummary: result.assistantSummary } : {}),
      ...(result.assistantSummaryTruncated ? { assistantSummaryTruncated: true } : {}),
      ...(result.pendingPermission ? { pendingPermission: result.pendingPermission } : {}),
    };
  }

  async function callTool(name: string, rawArgs: unknown, caller: YardMcpCaller | undefined, signal: AbortSignal): Promise<unknown> {
    const args = isRecord(rawArgs) ? rawArgs : {};

    if (name.startsWith('superagent_') && options.superagent?.enabled()) return options.superagent.callTool(name, args, caller);
    switch (name) {
      case 'yard_list_projects': {
        const projects = await options.listProjects();
        const acpHarnesses = options.acp instanceof AcpHarnessRegistry
          ? options.acp.listHarnesses().map(h => ({ harness: h.id, label: h.label, available: h.available }))
          : [{ harness: options.acp.harnessId, label: options.acp.harnessLabel, available: true }];
        const availableLocalHarnesses = ['codex', ...acpHarnesses.filter(h => h.available).map(h => h.harness)];
        return {
          projects: projects.map(p => ({
            projectId: p.projectId,
            label: p.label,
            path: p.path,
            hostId: p.hostId,
            projectKind: p.projectKind,
            harnesses: p.projectKind === 'local' ? availableLocalHarnesses : ['codex'],
          })),
          harnesses: [
            { harness: 'codex', label: 'Codex', available: true },
            ...acpHarnesses,
          ],
        };
      }

      case 'yard_list_threads': {
        const rawHarnessFilter = typeof args.harness === 'string' && args.harness.trim() && args.harness.trim().toLowerCase() !== 'all'
          ? args.harness.trim() : undefined;
        const normalizedFilter = rawHarnessFilter ? normalizeHarnessInput(rawHarnessFilter, defaultAcpHarnessId()) : null;
        const includeAcp = !normalizedFilter || normalizedFilter.engine === 'acp';
        const includeCodex = !normalizedFilter || normalizedFilter.engine === 'codex';
        const specificAcpId = normalizedFilter?.engine === 'acp' ? normalizedFilter.harnessId : undefined;
        const projectIdFilter = typeof args.projectId === 'string' && args.projectId.trim() ? args.projectId.trim() : undefined;
        const limit = clampInt(args.limit, 20, 1, 100);
        const projects = await options.listProjects();
        const projectById = new Map(projects.map(project => [project.projectId, project]));
        const projectFor = (projectId: string | null | undefined, cwd: string | undefined, hostId: string) => {
          if (projectId && projectById.has(projectId)) return projectById.get(projectId)!;
          if (hostId === 'local' && cwd) {
            const matched = matchProjectForCwd(cwd, options.localProjectRoots());
            if (matched && projectById.has(matched)) return projectById.get(matched)!;
          }
          return undefined;
        };
        const rows: Array<{
          harness: string; hostId: string; threadId: string; title: string;
          projectId: string; projectLabel: string; cwd: string; status: 'running' | 'idle' | 'awaiting_permission' | 'error';
          route: string; updatedAt: number; turnCount: number; live?: LiveState;
        }> = [];

        if (includeAcp) {
          const acpList = options.acp.listSidebarThreads(options.localProjectRoots());
          const acpRows = await Promise.all(acpList.threads.map(async thread => {
            const harness = thread.harnessId ?? defaultAcpHarnessId();
            if (projectIdFilter && thread.projectId !== projectIdFilter) return null;
            if (specificAcpId && harness !== specificAcpId) return null;
            const service = acpServiceForSession(thread.id, harness);
            let snapshot = service.getSession(thread.id);
            const stored = options.acp.store.get(thread.id);
            const project = projectFor(thread.projectId, thread.cwd, 'local');
            const status: 'running' | 'idle' | 'awaiting_permission' | 'error' = snapshot?.pendingPermissions.length
              ? 'awaiting_permission'
              : thread.attention === 'approval' ? 'awaiting_permission'
                : snapshot?.running || thread.active ? 'running'
                  : thread.error ? 'error' : 'idle';
            const validTurns = snapshot
              ? splitAcpItemsIntoTurns(acpEventsToItems(snapshot.events, {
                cwd: snapshot.cwd,
                harnessId: snapshot.harnessId ?? service.harnessId,
              }))
                .map(items => summarizeTurnItems(items, 'completed', false)).filter(isNonEmptyTurn).length
              : stored?.turnCount ?? 0;
            const live = status === 'running' || status === 'awaiting_permission'
              ? snapshot && acpLive(snapshot) || {
                elapsedSec: 0,
                lastActivity: 'No activity recorded',
                ...(status === 'awaiting_permission' ? { pendingPermission: { tool: 'approval', summary: 'Permission approval requested' } } : {}),
              }
              : undefined;
            return {
              harness, hostId: 'local', threadId: thread.id, title: thread.title,
              projectId: thread.projectId ?? project?.projectId ?? '', projectLabel: project?.label ?? '', cwd: thread.cwd ?? project?.path ?? '',
              status, route: threadRoute('acp', 'local', thread.id), updatedAt: thread.recencyAt ?? Math.floor(Date.now() / 1000),
              turnCount: validTurns, ...(live ? { live } : {}),
            };
          }));
          rows.push(...acpRows.filter((row): row is NonNullable<typeof row> => row !== null));
        }

        const unavailableHosts: string[] = [];
        if (includeCodex) {
          const localRoots = options.localProjectRoots();
          await Promise.all(options.hostIds().map(async hostId => {
            try {
              const connection = await options.connectionFor(hostId);
              const page = await connection.request<{ data: AppServerThread[] }>('thread/list', {
                archived: false, limit, sortKey: 'updated_at', modelProviders: [],
                sourceKinds: ['cli', 'vscode', 'appServer'], useStateDbOnly: true,
              }, { timeoutMs: 10_000 });
              for (const thread of page.data) {
                const pid = thread.projectId ?? (hostId === 'local' && thread.cwd ? matchProjectForCwd(thread.cwd, localRoots) : null);
                if (projectIdFilter && pid !== projectIdFilter) continue;
                const project = projectFor(pid, thread.cwd, hostId);
                const updatedAt = thread.updatedAt ?? thread.recencyAt ?? thread.createdAt ?? Math.floor(Date.now() / 1000);
                const status = codexStatusOf(thread);
                rows.push({
                  harness: 'codex', hostId, threadId: thread.id, title: thread.name?.trim() || thread.id,
                  projectId: pid ?? project?.projectId ?? '', projectLabel: project?.label ?? '', cwd: thread.cwd ?? project?.path ?? '',
                  status, route: threadRoute('codex', hostId, thread.id), updatedAt,
                  turnCount: Array.isArray(thread.turns) ? thread.turns.length : 0,
                  ...(status === 'running' || status === 'awaiting_permission' ? { live: codexLive(thread) } : {}),
                });
              }
            } catch { unavailableHosts.push(hostId); }
          }));
        }

        rows.sort((a, b) => b.updatedAt - a.updatedAt);
        return {
          threads: rows.slice(0, limit).map(row => ({
            threadId: row.threadId, title: row.title, harness: row.harness, hostId: row.hostId,
            projectLabel: row.projectLabel, projectId: row.projectId, cwd: row.cwd, route: row.route,
            status: row.status, updatedAtIso: isoTimestamp(row.updatedAt), age: ageLabel(row.updatedAt), turnCount: row.turnCount,
            ...(row.live ? { live: row.live } : {}),
          })),
          ...(unavailableHosts.length ? { unavailableHosts } : {}),
        };
      }

      case 'yard_create_thread': {
        const resolved = normalizeHarnessInput(args.harness, defaultAcpHarnessId());
        if (!resolved) throw new Error('harness is required (e.g. "codex", "antigravity", or "agy").');
        const prompt = typeof args.prompt === 'string' ? args.prompt.trim() : '';
        if (!prompt) throw new Error('prompt is required and cannot be empty.');
        const title = typeof args.title === 'string' && args.title.trim() ? args.title.trim() : undefined;
        const model = typeof args.model === 'string' && args.model.trim() ? args.model.trim() : undefined;
        const mode = typeof args.mode === 'string' && args.mode.trim() ? args.mode.trim() : undefined;
        const thinking = typeof args.thinking === 'string' && args.thinking.trim() ? args.thinking.trim() : undefined;
        const parent = explicitParent(args, caller);
        const shouldWait = args.wait === true;
        const timeoutMs = clampInt(args.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS, 1000, MAX_WAIT_TIMEOUT_MS);

        const projects = await options.listProjects();
        let project: YardMcpProject | null = null;
        let hostId = 'local';
        let cwd = options.defaultWorkspace;

        if (typeof args.projectId === 'string' && args.projectId.trim()) {
          project = projects.find(p => p.projectId === args.projectId) ?? null;
          if (!project) throw new Error(`Unknown projectId: ${args.projectId}. Call yard_list_projects first.`);
          hostId = project.hostId;
          cwd = project.path;
        } else if (typeof args.cwd === 'string' && args.cwd.trim()) {
          cwd = args.cwd.trim();
          const matchedId = matchProjectForCwd(cwd, options.localProjectRoots());
          if (matchedId) project = projects.find(p => p.projectId === matchedId && p.hostId === 'local') ?? null;
        } else {
          const matchedId = matchProjectForCwd(cwd, options.localProjectRoots());
          if (matchedId) project = projects.find(p => p.projectId === matchedId && p.hostId === 'local') ?? null;
        }

        if (resolved.engine === 'acp') {
          if (hostId !== 'local') {
            throw new Error(`Harness "${resolved.harness}" is only supported on local projects, not remote host "${hostId}".`);
          }
          const service = acpService(resolved.harnessId);
          const session = await service.createSession({
            cwd,
            modelId: model,
            modeId: mode,
            prompt,
            title,
            projectId: project?.projectId ?? null,
          });
          const actualHarness = session.harnessId ?? service.harnessId;
          const childRef: ThreadLineageRef = { engine: 'acp', hostId: 'local', id: session.sessionId };
          if (parent) await recordLineage(parent, childRef.engine, childRef.hostId, childRef.id);
          else options.onUnattributedCreate?.(childRef);
          const route = threadRoute('acp', 'local', session.sessionId);
          if (!shouldWait) {
            return { harness: actualHarness, hostId: 'local', threadId: session.sessionId, title: session.title, cwd: session.cwd, route, status: 'running' };
          }
          const waited = await waitTargets([{ engine: 'acp', harness: actualHarness, harnessId: actualHarness, hostId: 'local', threadId: session.sessionId }], timeoutMs, signal);
          if (!parent) options.onUnattributedCreate?.(childRef);
          return dispatchWaitResult({ harness: actualHarness, hostId: 'local', threadId: session.sessionId, title: session.title, cwd: session.cwd, route }, waited.results[0]!);
        }

        const connection = await options.connectionFor(hostId);
        const resolvedProjectId = project
          ? (options.projectIdForStart ? await options.projectIdForStart(project, hostId) : project.projectId)
          : null;
        const effectiveProject = project && resolvedProjectId ? { ...project, projectId: resolvedProjectId } : project;
        const config = await options.configFor(hostId, cwd);
        const { thread } = await connection.request<{ thread: AppServerThread }>('thread/start', {
          cwd,
          historyMode: 'paginated',
          ...(resolvedProjectId ? { projectId: resolvedProjectId } : {}),
          config,
        }, { mutating: true });
        await options.setMembership(thread.id, hostId, effectiveProject, cwd, thread);
        if (title) {
          await connection.request('thread/name/set', { threadId: thread.id, name: title }, { mutating: true }).catch(() => {});
        }
        await startCodexTurn(hostId, connection, {
          threadId: thread.id,
          input: [{ type: 'text', text: prompt }],
          ...(model ? { model } : {}),
          ...(thinking ? { effort: thinking } : {}),
        });
        const childRef: ThreadLineageRef = { engine: 'codex', hostId, id: thread.id };
        if (parent) await recordLineage(parent, childRef.engine, childRef.hostId, childRef.id);
        else options.onUnattributedCreate?.(childRef);
        const route = threadRoute('codex', hostId, thread.id);
        if (!shouldWait) {
          return { harness: 'codex', hostId, threadId: thread.id, title: title ?? thread.name ?? thread.id, cwd, route, status: 'running' };
        }
        const waited = await waitTargets([{ engine: 'codex', harness: 'codex', hostId, threadId: thread.id }], timeoutMs, signal);
        if (!parent) options.onUnattributedCreate?.(childRef);
        return dispatchWaitResult({ harness: 'codex', hostId, threadId: thread.id, title: title ?? thread.name ?? thread.id, cwd, route }, waited.results[0]!);
      }

      case 'yard_send_message': {
        const threadId = typeof args.threadId === 'string' ? args.threadId.trim() : '';
        if (!threadId) throw new Error('threadId is required.');
        const prompt = typeof args.prompt === 'string' ? args.prompt.trim() : '';
        if (!prompt) throw new Error('prompt is required and cannot be empty.');
        const resolved = resolveTargetHarness(threadId, args.harness);
        const hostId = resolved.engine === 'acp' ? 'local' : (typeof args.hostId === 'string' && args.hostId.trim() ? args.hostId.trim() : 'local');
        const shouldWait = args.wait === true;
        const timeoutMs = clampInt(args.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS, 1000, MAX_WAIT_TIMEOUT_MS);

        assertNotCycle(caller, resolved.engine, hostId, threadId);

        if (resolved.engine === 'acp') {
          const service = acpServiceForSession(threadId, resolved.harnessId);
          if (!service.getSession(threadId)) await service.loadSession(threadId);
          await service.sendPrompt(threadId, prompt);
          const route = threadRoute('acp', 'local', threadId);
          if (!shouldWait) return { harness: service.harnessId, hostId: 'local', threadId, route, status: 'running' };
          const waited = await waitTargets([{ engine: 'acp', harness: service.harnessId, harnessId: service.harnessId, hostId: 'local', threadId }], timeoutMs, signal);
          const snapshot = service.getSession(threadId);
          return dispatchWaitResult({ harness: service.harnessId, hostId: 'local', threadId, title: snapshot?.title ?? threadId, cwd: snapshot?.cwd ?? options.defaultWorkspace, route }, waited.results[0]!);
        }

        cancelIdle(lineageKey('codex', hostId, threadId));
        const connection = await options.connectionFor(hostId);
        const { thread } = await connection.request<{ thread: AppServerThread }>('thread/read', { threadId, includeTurns: false }, { timeoutMs: 15_000 });
        if (thread.status.type === 'notLoaded') {
          const config = await options.configFor(hostId, thread.cwd || options.defaultWorkspace);
          await connection.request('thread/resume', { threadId, config }, { mutating: true });
        }
        const model = typeof args.model === 'string' && args.model.trim() ? args.model.trim() : undefined;
        const thinking = typeof args.thinking === 'string' && args.thinking.trim() ? args.thinking.trim() : undefined;
        await startCodexTurn(hostId, connection, {
          threadId,
          input: [{ type: 'text', text: prompt }],
          ...(model ? { model } : {}),
          ...(thinking ? { effort: thinking } : {}),
        });
        const route = threadRoute('codex', hostId, threadId);
        if (!shouldWait) return { harness: 'codex', hostId, threadId, route, status: 'running' };
        const waited = await waitTargets([{ engine: 'codex', harness: 'codex', hostId, threadId }], timeoutMs, signal);
        return dispatchWaitResult({ harness: 'codex', hostId, threadId, title: thread.name?.trim() || threadId, cwd: thread.cwd || options.defaultWorkspace, route }, waited.results[0]!);
      }

      case 'yard_wait_threads': {
        const rawTargets = Array.isArray(args.targets) ? args.targets : [];
        if (!rawTargets.length) throw new Error('targets must be a non-empty array.');
        const timeoutMs = clampInt(args.timeoutMs, DEFAULT_WAIT_TIMEOUT_MS, 1000, MAX_WAIT_TIMEOUT_MS);
        const targets: WaitTarget[] = [];
        const seen = new Set<string>();
        for (const item of rawTargets) {
          const obj = isRecord(item) ? item : {};
          const threadId = typeof obj.threadId === 'string' ? obj.threadId.trim() : '';
          if (!threadId) throw new Error('Each target requires threadId.');
          const resolved = resolveTargetHarness(threadId, obj.harness);
          const hostId = resolved.engine === 'acp' ? 'local' : (typeof obj.hostId === 'string' && obj.hostId.trim() ? obj.hostId.trim() : 'local');
          assertNotCycle(caller, resolved.engine, hostId, threadId);
          const key = lineageKey(resolved.engine, hostId, threadId);
          if (seen.has(key)) throw new Error(`Duplicate target in yard_wait_threads: ${key}`);
          seen.add(key);
          targets.push({ engine: resolved.engine, harness: resolved.harness, hostId, threadId, ...(resolved.harnessId ? { harnessId: resolved.harnessId } : {}) });
        }
        return await waitTargets(targets, timeoutMs, signal);
      }

      case 'yard_read_thread': {
        const threadId = typeof args.threadId === 'string' ? args.threadId.trim() : '';
        if (!threadId) throw new Error('threadId is required.');
        const resolved = resolveTargetHarness(threadId, args.harness);
        const hostId = resolved.engine === 'acp' ? 'local' : (typeof args.hostId === 'string' && args.hostId.trim() ? args.hostId.trim() : 'local');
        const turnLimit = clampInt(args.turnLimit, 2, 1, 20);
        const view = args.view === 'assistant_only' || args.view === 'full' ? args.view : 'compact';
        const maxUserChars = clampInt(args.maxUserChars, 500, 1, MAX_READ_CHARS);
        const maxChars = clampInt(args.maxChars, DEFAULT_READ_CHARS, 500, MAX_READ_CHARS);
        const includeToolTrace = args.includeToolTrace === true;
        return resolved.engine === 'acp'
          ? await readAcpThread(threadId, turnLimit, view, maxUserChars, maxChars, includeToolTrace, resolved.harnessId)
          : await readCodexThread(threadId, hostId, turnLimit, view, maxUserChars, maxChars, includeToolTrace);
      }

      case 'yard_manage_thread': {
        const threadId = typeof args.threadId === 'string' ? args.threadId.trim() : '';
        if (!threadId) throw new Error('threadId is required.');
        const action = args.action;
        if (action !== 'rename' && action !== 'pin' && action !== 'unpin' && action !== 'archive' && action !== 'unarchive') {
          throw new Error('action must be one of "rename", "pin", "unpin", "archive", "unarchive".');
        }
        const title = typeof args.title === 'string' ? args.title.trim() : '';
        if (action === 'rename' && !title) throw new Error('title is required when action="rename".');
        const resolved = resolveTargetHarness(threadId, args.harness);
        const hostId = resolved.engine === 'acp' ? 'local' : (typeof args.hostId === 'string' && args.hostId.trim() ? args.hostId.trim() : 'local');

        if (resolved.engine === 'acp') {
          const service = acpServiceForSession(threadId, resolved.harnessId);
          if (action === 'rename') service.renameSession(threadId, title);
          else if (action === 'pin') service.setPinned(threadId, true);
          else if (action === 'unpin') service.setPinned(threadId, false);
          else if (action === 'archive') await service.setArchived(threadId, true);
          else if (action === 'unarchive') await service.setArchived(threadId, false);
          return {
            success: true,
            harness: service.harnessId,
            hostId: 'local',
            threadId,
            action,
            ...(action === 'rename' ? { title } : {}),
            route: threadRoute('acp', 'local', threadId),
          };
        }

        const connection = await options.connectionFor(hostId);
        if (action === 'rename') {
          await connection.request('thread/name/set', { threadId, name: title }, { mutating: true });
        } else if (action === 'pin' || action === 'unpin') {
          if (!options.setCodexPinned) throw new Error('Codex thread pinning is not configured on this host.');
          await options.setCodexPinned(threadId, hostId, action === 'pin');
        } else if (action === 'archive') {
          const key = lineageKey('codex', hostId, threadId);
          cancelIdle(key);
          const active = await connection.request('thread/read', { threadId, includeTurns: false })
            .then(({ thread }) => thread.status.type === 'active').catch(() => false);
          await connection.request('thread/archive', { threadId }, { mutating: true });
          cancelIdle(key);
          const unload = () => connection.request('thread/unsubscribe', { threadId }, { mutating: true });
          if (active) {
            deferred.set(key, unload);
            await flushDeferred(hostId, threadId);
          } else if (!deferUnload(hostId, threadId, unload)) {
            managed.delete(key);
            await unload().catch(() => {});
          }
        } else if (action === 'unarchive') {
          await connection.request('thread/unarchive', { threadId }, { mutating: true });
        }
        return {
          success: true,
          harness: 'codex',
          hostId,
          threadId,
          action,
          ...(action === 'rename' ? { title } : {}),
          route: threadRoute('codex', hostId, threadId),
        };
      }

      default:
        throw Object.assign(new Error(`Unknown Yard MCP tool: ${name}`), { code: -32601 });
    }
  }

  const server = createServer(socket => {
    if (closing) { socket.destroy(); return; }
    clients.add(socket);
    const pending = new Map<RpcId, AbortController>();
    let buffer = '';

    const cleanup = () => {
      for (const controller of pending.values()) controller.abort();
      pending.clear();
      clients.delete(socket);
    };
    socket.once('close', cleanup);
    socket.on('error', () => { cleanup(); socket.destroy(); });

    const reply = (id: RpcId | null, body: { result: unknown } | { error: { code: number; message: string } }) => {
      if (socket.destroyed) return;
      socket.write(JSON.stringify({ jsonrpc: '2.0', id, ...body }) + '\n');
    };

    const handleLine = (line: string) => {
      let msg: unknown;
      try { msg = JSON.parse(line); }
      catch { reply(null, { error: { code: -32700, message: 'Invalid JSON.' } }); return; }
      if (!isRecord(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
        reply(null, { error: { code: -32600, message: 'Invalid JSON-RPC request.' } }); return;
      }
      const id = typeof msg.id === 'string' || (typeof msg.id === 'number' && Number.isFinite(msg.id)) ? msg.id : null;
      if (msg.method === 'tools/list') {
        reply(id, { result: { tools: options.superagent?.enabled() ? [...YARD_MCP_TOOLS, ...superAgentTools()] : YARD_MCP_TOOLS } });
        return;
      }
      if (msg.method === 'tools/call') {
        const params = isRecord(msg.params) ? msg.params : {};
        const toolName = typeof params.name === 'string' ? params.name : '';
        const callerRaw = isRecord(params.caller) ? params.caller : undefined;
        const caller: YardMcpCaller | undefined = callerRaw ? {
          engine: callerRaw.engine === 'codex' || callerRaw.engine === 'acp' || callerRaw.engine === 'external' ? callerRaw.engine : undefined,
          threadId: typeof callerRaw.threadId === 'string' && callerRaw.threadId ? callerRaw.threadId : undefined,
          hostId: typeof callerRaw.hostId === 'string' && callerRaw.hostId ? callerRaw.hostId : undefined,
          superagentToken: typeof callerRaw.superagentToken === 'string' && callerRaw.superagentToken ? callerRaw.superagentToken : undefined,
        } : undefined;
        const controller = new AbortController();
        if (id !== null) pending.set(id, controller);
        void callTool(toolName, params.arguments, caller, controller.signal).then(result => {
          reply(id, { result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }], isError: false } });
        }, cause => {
          const message = errorMessage(cause) || 'Tool call failed.';
          reply(id, { result: { content: [{ type: 'text', text: message }], isError: true } });
        }).finally(() => {
          if (id !== null) pending.delete(id);
        });
        return;
      }
      reply(id, { error: { code: -32601, message: `Unsupported method: ${msg.method}` } });
    };

    socket.setEncoding('utf8');
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      if (Buffer.byteLength(buffer) > MAX_LINE_BYTES) {
        cleanup();
        socket.destroy();
        return;
      }
      let idx = buffer.indexOf('\n');
      while (idx >= 0) {
        const line = buffer.slice(0, idx).trim();
        buffer = buffer.slice(idx + 1);
        if (line) handleLine(line);
        idx = buffer.indexOf('\n');
      }
    });
  });

  const atomicBindPath = Buffer.byteLength(socketPath) <= 98
    ? `${socketPath}.${randomBytes(3).toString('hex')}`
    : undefined;
  const bindPath = atomicBindPath ?? socketPath;
  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(bindPath, () => { server.off('error', rejectListen); resolveListen(); });
  });
  await chmod(bindPath, 0o600);
  if (atomicBindPath) {
    await rename(atomicBindPath, socketPath);
  }
  let socketIno: number | undefined;
  try { socketIno = (await stat(socketPath)).ino; } catch {}

  return {
    socketPath,
    stdioEntryPath,
    codexConfig: yardMcpCodexConfig(stdioEntryPath, socketPath, { localHttpUrl: options.localHttpUrl }),
    codexConfigFor(configured?: unknown) {
      return yardMcpCodexConfig(stdioEntryPath, socketPath, { localHttpUrl: options.localHttpUrl, configured });
    },
    acpMcpServers(sessionId?: string): AcpMcpServerSpec[] {
      const localHttpUrl = options.localHttpUrl?.trim();
      if (localHttpUrl) {
        return [{
          type: 'http',
          name: 'yard',
          url: localHttpUrl,
          headers: [
            { name: 'X-Yard-Caller-Engine', value: 'acp' },
            ...(sessionId ? [{ name: 'X-Yard-Caller-Thread-Id', value: sessionId }] : []),
          ],
        }];
      }
      return [{
        name: 'yard',
        command: process.execPath,
        args: [existsSync(stableEntry)?stableEntry:stdioEntryPath],
        env: [
          { name: 'YARD_MCP_SOCKET', value: socketPath },
          { name: 'YARD_CALLER_ENGINE', value: 'acp' },
          ...(sessionId ? [{ name: 'YARD_CALLER_THREAD_ID', value: sessionId }] : []),
        ],
      }];
    },
    callTool,
    observe,
    deferUnload,
    close() {
      closing = true;
      for (const timer of idleTimers.values()) clearTimeout(timer);
      idleTimers.clear();
      managed.clear();
      waiters.clear();
      deferred.clear();
      closePromise ??= (async () => {
        for (const socket of clients) socket.destroy();
        clients.clear();
        await new Promise<void>(done => server.close(() => done()));
        try {
          if (socketIno === undefined || (await stat(socketPath)).ino === socketIno) {
            await rm(socketPath, { force: true });
          }
        } catch {}
      })();
      return closePromise;
    },
  };
}
