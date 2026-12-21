import { chmod, rm } from 'node:fs/promises';
import { createServer, type Socket } from 'node:net';
import { resolve } from 'node:path';
import { acpEventsToItems, displayItemEntries, isDisplayReadableReply } from '@agent-yard/agent-core';
import { errorMessage, isRecord, type AppServerItem, type AppServerRpcMessage, type AppServerThread, type AppServerTurn, type RpcId } from '@agent-yard/protocol';
import type { CodexConnection } from '../codex/codex.ts';
import { preparePrivateSocket } from '../codex/private-socket.ts';
import { AcpHarnessRegistry } from '../features/acp/acp-registry.ts';
import type { AcpMcpServerSpec, AcpService } from '../features/acp/acp-service.ts';
import { matchProjectForCwd, type LocalProjectRoot } from '../features/acp/acp-store.ts';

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
}

export interface YardMcpHostOptions {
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
}

export interface ResolvedHarness {
  engine: YardEngine;
  harness: string;
  harnessId?: string;
}

export function normalizeHarnessInput(
  rawHarness: unknown,
  legacyEngine?: unknown,
  legacyHarnessId?: unknown,
  defaultAcpHarness = 'antigravity',
): ResolvedHarness | null {
  if (typeof rawHarness === 'string' && rawHarness.trim()) {
    const token = rawHarness.trim();
    const lower = token.toLowerCase();
    if (lower === 'codex') return { engine: 'codex', harness: 'codex' };
    if (lower === 'agy' || lower === 'antigravity') return { engine: 'acp', harness: 'antigravity', harnessId: 'antigravity' };
    if (lower === 'acp') {
      const id = typeof legacyHarnessId === 'string' && legacyHarnessId.trim() ? legacyHarnessId.trim() : defaultAcpHarness;
      return { engine: 'acp', harness: id, harnessId: id };
    }
    return { engine: 'acp', harness: token, harnessId: token };
  }
  if (legacyEngine === 'codex') return { engine: 'codex', harness: 'codex' };
  if (legacyEngine === 'acp') {
    const id = typeof legacyHarnessId === 'string' && legacyHarnessId.trim() ? legacyHarnessId.trim() : defaultAcpHarness;
    return { engine: 'acp', harness: id, harnessId: id };
  }
  return null;
}

export interface YardMcpToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const YARD_MCP_TOOLS: readonly YardMcpToolDefinition[] = [
  {
    name: 'yard_list_projects',
    description: 'List local and connected remote projects owned by Agent Yard along with available harnesses (e.g. "codex", "antigravity").',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: 'yard_list_threads',
    description: 'List active Agent Yard conversations across all harnesses (Codex and ACP), optionally filtered by projectId or harness.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Optional Yard projectId to filter threads.' },
        harness: { type: 'string', description: 'Optional harness filter: "all" (default), "codex", "antigravity" (alias "agy"), or another registered ACP harness ID.' },
        limit: { type: 'integer', minimum: 1, maximum: 100, description: 'Maximum threads to return (default: 20).' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'yard_create_thread',
    description: 'Create a real, visible conversation in Agent Yard under a project on the chosen harness ("codex", "antigravity"/"agy", etc.) and start a turn.',
    inputSchema: {
      type: 'object',
      properties: {
        harness: { type: 'string', description: 'Target harness: "codex", "antigravity" (alias "agy"), or another registered ACP harness ID.' },
        projectId: { type: 'string', description: 'Yard projectId from yard_list_projects.' },
        cwd: { type: 'string', description: 'Optional absolute working directory (used when projectId is omitted; local only).' },
        prompt: { type: 'string', description: 'Initial user prompt to send to the new thread.' },
        title: { type: 'string', description: 'Optional custom thread title.' },
        model: { type: 'string', description: 'Optional model ID override.' },
        mode: { type: 'string', description: 'Optional ACP mode ID override (ACP harnesses only).' },
        thinking: { type: 'string', description: 'Optional Codex reasoning effort override (Codex only).' },
        wait: { type: 'boolean', description: 'If true, wait for the turn to complete (or request permission) before returning.' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: MAX_WAIT_TIMEOUT_MS, description: 'Wait timeout in ms when wait=true (default: 120000).' },
      },
      required: ['harness', 'prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_send_message',
    description: 'Send a follow-up prompt to an existing Agent Yard conversation. Harness is auto-resolved from threadId when omitted.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string', description: 'Target threadId (Codex) or sessionId (ACP).' },
        prompt: { type: 'string', description: 'Follow-up prompt text.' },
        harness: { type: 'string', description: 'Optional harness hint ("codex", "antigravity"/"agy", etc.); auto-resolved from threadId if omitted.' },
        hostId: { type: 'string', description: 'Optional hostId for remote Codex threads (default: local).' },
        model: { type: 'string', description: 'Optional Codex model override.' },
        thinking: { type: 'string', description: 'Optional Codex reasoning effort override.' },
        wait: { type: 'boolean', description: 'If true, wait for completion or permission request before returning.' },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: MAX_WAIT_TIMEOUT_MS, description: 'Wait timeout in ms when wait=true.' },
      },
      required: ['threadId', 'prompt'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_wait_threads',
    description: 'Wait concurrently for one or more Agent Yard threads to finish their current turn. Returns early immediately if any target enters awaiting_permission so the user can approve it in Yard.',
    inputSchema: {
      type: 'object',
      properties: {
        targets: {
          type: 'array',
          minItems: 1,
          maxItems: 16,
          items: {
            type: 'object',
            properties: {
              threadId: { type: 'string' },
              harness: { type: 'string', description: 'Optional harness hint; auto-resolved from threadId if omitted.' },
              hostId: { type: 'string' },
            },
            required: ['threadId'],
            additionalProperties: false,
          },
        },
        timeoutMs: { type: 'integer', minimum: 1000, maximum: MAX_WAIT_TIMEOUT_MS, description: 'Wait timeout in ms (default: 120000).' },
      },
      required: ['targets'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_read_thread',
    description: 'Read recent turns from any Agent Yard conversation. Harness is auto-resolved from threadId when omitted.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        harness: { type: 'string', description: 'Optional harness hint; auto-resolved from threadId if omitted.' },
        hostId: { type: 'string', description: 'Optional hostId for remote Codex threads (default: local).' },
        turnLimit: { type: 'integer', minimum: 1, maximum: 20, description: 'Number of recent turns to return (default: 3).' },
        includeTools: { type: 'boolean', description: 'Include concise tool call summaries (default: false).' },
        maxChars: { type: 'integer', minimum: 500, maximum: MAX_READ_CHARS, description: 'Maximum total characters across returned turns (default: 8000).' },
      },
      required: ['threadId'],
      additionalProperties: false,
    },
  },
  {
    name: 'yard_manage_thread',
    description: 'Manage an Agent Yard conversation sidebar state (rename, pin, unpin, archive, unarchive) across both Codex and ACP harnesses.',
    inputSchema: {
      type: 'object',
      properties: {
        threadId: { type: 'string' },
        action: { type: 'string', enum: ['rename', 'pin', 'unpin', 'archive', 'unarchive'] },
        title: { type: 'string', description: 'New thread title (required when action="rename").' },
        harness: { type: 'string', description: 'Optional harness hint; auto-resolved from threadId if omitted.' },
        hostId: { type: 'string', description: 'Optional hostId for remote Codex threads (default: local).' },
      },
      required: ['threadId', 'action'],
      additionalProperties: false,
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

function summarizeTurnItems(items: readonly AppServerItem[], turnStatus: string | undefined, includeTools: boolean) {
  const entries = displayItemEntries(items, { turnStatus });
  const prompts: string[] = [];
  const replies: string[] = [];
  const tools: Array<{ tool: string; status: string; summary?: string }> = [];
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
    } else if (includeTools && (entry.item.type === 'mcpToolCall' || entry.item.type === 'commandExecution')) {
      const toolName = typeof raw.tool === 'string' ? raw.tool : typeof raw.command === 'string' ? raw.command : entry.item.type;
      const status = typeof raw.status === 'string' ? raw.status : 'completed';
      const resultObj = isRecord(raw.result) ? raw.result : undefined;
      const contentArr = Array.isArray(resultObj?.content) ? resultObj.content : [];
      const firstText = contentArr.find(c => isRecord(c) && typeof c.text === 'string');
      const output = isRecord(firstText) && typeof firstText.text === 'string'
        ? firstText.text
        : typeof raw.aggregatedOutput === 'string' ? raw.aggregatedOutput : undefined;
      tools.push({
        tool: toolName,
        status,
        ...(output ? { summary: output.slice(0, 300) } : {}),
      });
    }
  }

  return {
    user: prompts.join('\n\n') || null,
    assistant: replies.at(-1) ?? null,
    ...(includeTools && tools.length ? { tools } : {}),
    ...(errors.length ? { errors } : {}),
  };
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

function truncateTurns(
  turns: Array<{ user: string | null; assistant: string | null; tools?: Array<{ tool: string; status: string; summary?: string }>; errors?: string[] }>,
  maxChars: number,
) {
  let remaining = maxChars;
  const out = [];
  for (let i = turns.length - 1; i >= 0 && remaining > 0; i--) {
    const turn = turns[i]!;
    const take = (value: string | null, budget: number) => {
      if (!value) return null;
      if (value.length <= budget) return value;
      return value.slice(0, Math.max(0, budget - 14)) + '… [truncated]';
    };
    const assistant = take(turn.assistant, Math.min(remaining, Math.floor(maxChars * 0.75)));
    if (assistant) remaining -= assistant.length;
    const user = take(turn.user, Math.min(remaining, Math.floor(maxChars * 0.25)));
    if (user) remaining -= user.length;
    out.unshift({
      user,
      assistant,
      ...(turn.tools ? { tools: turn.tools } : {}),
      ...(turn.errors ? { errors: turn.errors } : {}),
    });
  }
  return out;
}

function codexStatusOf(thread: AppServerThread): 'idle' | 'running' | 'awaiting_permission' | 'error' {
  if (thread.status.type === 'systemError') return 'error';
  if (thread.status.type !== 'active') return 'idle';
  const flags = Array.isArray(thread.status.activeFlags) ? thread.status.activeFlags : [];
  if (flags.some(flag => /approval|input/i.test(String(flag)))) return 'awaiting_permission';
  return 'running';
}

export function yardMcpCodexConfig(stdioEntryPath: string, socketPath: string) {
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
  await preparePrivateSocket(socketPath, 'Yard MCP');

  const parents = new Map<string, string>();
  const clients = new Set<Socket>();
  let closing = false;

  function callerKeyOf(caller: YardMcpCaller | undefined): string | null {
    if (!caller?.threadId || (caller.engine !== 'codex' && caller.engine !== 'acp')) return null;
    return lineageKey(caller.engine, caller.hostId || 'local', caller.threadId);
  }

  function assertNotCycle(caller: YardMcpCaller | undefined, targetEngine: YardEngine, targetHostId: string, targetThreadId: string) {
    const sourceKey = callerKeyOf(caller);
    if (!sourceKey) return;
    const targetKey = lineageKey(targetEngine, targetHostId, targetThreadId);
    if (sourceKey === targetKey) {
      throw new Error('Cannot target the calling thread (self-call guard).');
    }
    const visited = new Set<string>([sourceKey]);
    let cursor: string | undefined = parents.get(sourceKey);
    while (cursor) {
      if (cursor === targetKey) {
        throw new Error('Cannot target an ancestor thread (cycle guard).');
      }
      if (visited.has(cursor)) break;
      visited.add(cursor);
      cursor = parents.get(cursor);
    }
  }

  function recordLineage(caller: YardMcpCaller | undefined, childEngine: YardEngine, childHostId: string, childThreadId: string) {
    const parentKey = callerKeyOf(caller);
    if (!parentKey) return;
    const childKey = lineageKey(childEngine, childHostId, childThreadId);
    if (childKey !== parentKey) parents.set(childKey, parentKey);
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

  function resolveTargetHarness(
    threadId: string,
    rawHarness: unknown,
    legacyEngine?: unknown,
    legacyHarnessId?: unknown,
  ): ResolvedHarness {
    const explicit = normalizeHarnessInput(rawHarness, legacyEngine, legacyHarnessId, defaultAcpHarnessId());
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

  async function readAcpThread(sessionId: string, turnLimit: number, includeTools: boolean, maxChars: number, hintHarnessId?: string) {
    const service = acpServiceForSession(sessionId, hintHarnessId);
    let snapshot = service.getSession(sessionId);
    if (!snapshot || service.isSessionStale(sessionId)) {
      snapshot = await service.loadSession(sessionId, undefined, { refresh: Boolean(snapshot) });
    }
    const items = acpEventsToItems(snapshot.events, { cwd: snapshot.cwd });
    const rawTurns = splitAcpItemsIntoTurns(items).slice(-turnLimit);
    const summarized = rawTurns.map((turnItems, idx) =>
      summarizeTurnItems(turnItems, snapshot.running && idx === rawTurns.length - 1 ? 'inProgress' : 'completed', includeTools));
    const status = snapshot.pendingPermissions.length > 0
      ? 'awaiting_permission'
      : snapshot.running ? 'running'
      : snapshot.events.at(-1)?.kind === 'error' ? 'error' : 'idle';
    const harness = snapshot.harnessId ?? service.harnessId;
    return {
      harness,
      hostId: 'local',
      threadId: sessionId,
      title: snapshot.title,
      cwd: snapshot.cwd,
      route: threadRoute('acp', 'local', sessionId),
      status,
      pendingPermissions: snapshot.pendingPermissions.map(p => ({ requestId: p.requestId, title: p.title })),
      turns: truncateTurns(summarized, maxChars),
    };
  }

  async function readCodexThread(threadId: string, hostId: string, turnLimit: number, includeTools: boolean, maxChars: number) {
    const connection = await options.connectionFor(hostId);
    const { thread } = await connection.request<{ thread: AppServerThread }>('thread/read', { threadId, includeTurns: true }, { timeoutMs: 20_000 });
    const rawTurns: AppServerTurn[] = Array.isArray(thread.turns) ? thread.turns.slice(-turnLimit) : [];
    const summarized = rawTurns.map(turn => summarizeTurnItems(turn.items ?? [], turn.status, includeTools));
    return {
      harness: 'codex',
      hostId,
      threadId: thread.id,
      title: thread.name?.trim() || thread.id,
      cwd: thread.cwd,
      route: threadRoute('codex', hostId, thread.id),
      status: codexStatusOf(thread),
      turns: truncateTurns(summarized, maxChars),
    };
  }

  interface WaitTarget { engine: YardEngine; harness: string; threadId: string; hostId: string; harnessId?: string }
  interface WaitTargetResult {
    harness: string;
    hostId: string;
    threadId: string;
    route: string;
    status: 'completed' | 'running' | 'awaiting_permission' | 'error';
    reply?: string | null;
    error?: string | null;
    pendingPermissions?: Array<{ requestId: string; title: string }>;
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
        pendingPermissions: snapshot.pendingPermissions.map(p => ({ requestId: p.requestId, title: p.title })),
      };
    }
    if (snapshot.running) {
      return { harness, hostId: 'local', threadId: target.threadId, route, status: 'running' };
    }
    const items = acpEventsToItems(snapshot.events, { cwd: snapshot.cwd });
    const lastTurn = splitAcpItemsIntoTurns(items).at(-1) ?? [];
    const summary = summarizeTurnItems(lastTurn, 'completed', false);
    const lastEvent = snapshot.events.at(-1);
    const error = lastEvent?.kind === 'error' ? lastEvent.message : summary.errors?.at(-1) ?? null;
    return {
      harness, hostId: 'local', threadId: target.threadId, route,
      status: error ? 'error' : 'completed',
      reply: summary.assistant,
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
      return { harness: 'codex', hostId: target.hostId, threadId: target.threadId, route, status: 'awaiting_permission' };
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
      reply: summary.assistant,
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
            if (payload.type === 'meta' && !payload.running) void refreshOne(target);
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

  async function callTool(name: string, rawArgs: unknown, caller: YardMcpCaller | undefined, signal: AbortSignal): Promise<unknown> {
    const args = isRecord(rawArgs) ? rawArgs : {};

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
          ? args.harness.trim()
          : undefined;
        const normalizedFilter = rawHarnessFilter || args.engine === 'codex' || args.engine === 'acp'
          ? normalizeHarnessInput(rawHarnessFilter, args.engine, args.harnessId, defaultAcpHarnessId())
          : null;
        const includeAcp = !normalizedFilter || normalizedFilter.engine === 'acp';
        const includeCodex = !normalizedFilter || normalizedFilter.engine === 'codex';
        const specificAcpId = normalizedFilter?.engine === 'acp' && rawHarnessFilter?.toLowerCase() !== 'acp'
          ? normalizedFilter.harnessId
          : (typeof args.harnessId === 'string' && args.harnessId.trim() ? args.harnessId.trim() : undefined);
        const projectIdFilter = typeof args.projectId === 'string' && args.projectId.trim() ? args.projectId.trim() : undefined;
        const limit = clampInt(args.limit, 20, 1, 100);
        const rows: Array<{
          harness: string;
          hostId: string;
          threadId: string;
          title: string;
          projectId: string | null;
          cwd: string | null;
          status: string;
          route: string;
          updatedAt: number | null;
        }> = [];

        if (includeAcp) {
          const acpList = options.acp.listSidebarThreads(options.localProjectRoots());
          for (const thread of acpList.threads) {
            const harness = thread.harnessId ?? defaultAcpHarnessId();
            if (projectIdFilter && thread.projectId !== projectIdFilter) continue;
            if (specificAcpId && harness !== specificAcpId) continue;
            rows.push({
              harness,
              hostId: 'local',
              threadId: thread.id,
              title: thread.title,
              projectId: thread.projectId,
              cwd: thread.cwd ?? null,
              status: thread.attention === 'approval' ? 'awaiting_permission' : thread.active ? 'running' : thread.error ? 'error' : 'idle',
              route: threadRoute('acp', 'local', thread.id),
              updatedAt: thread.recencyAt ?? null,
            });
          }
        }

        if (includeCodex) {
          const unavailableHosts: string[] = [];
          const localRoots = options.localProjectRoots();
          await Promise.all(options.hostIds().map(async hostId => {
            try {
              const connection = await options.connectionFor(hostId);
              const page = await connection.request<{ data: AppServerThread[] }>('thread/list', {
                archived: false,
                limit,
                sortKey: 'updated_at',
                modelProviders: [],
                sourceKinds: ['cli', 'vscode', 'appServer'],
                useStateDbOnly: true,
              }, { timeoutMs: 10_000 });
              for (const thread of page.data) {
                const pid = thread.projectId ?? (hostId === 'local' && thread.cwd ? matchProjectForCwd(thread.cwd, localRoots) : null);
                if (projectIdFilter && pid !== projectIdFilter) continue;
                const meta = thread as AppServerThread & { updatedAt?: number };
                rows.push({
                  harness: 'codex',
                  hostId,
                  threadId: thread.id,
                  title: thread.name?.trim() || thread.id,
                  projectId: pid,
                  cwd: thread.cwd ?? null,
                  status: codexStatusOf(thread),
                  route: threadRoute('codex', hostId, thread.id),
                  updatedAt: typeof meta.updatedAt === 'number' ? meta.updatedAt : null,
                });
              }
            } catch {
              unavailableHosts.push(hostId);
            }
          }));
          rows.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
          return { threads: rows.slice(0, limit), ...(unavailableHosts.length ? { unavailableHosts } : {}) };
        }

        rows.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
        return { threads: rows.slice(0, limit) };
      }

      case 'yard_create_thread': {
        const resolved = normalizeHarnessInput(args.harness, args.engine, args.harnessId, defaultAcpHarnessId());
        if (!resolved) throw new Error('harness is required (e.g. "codex", "antigravity", or "agy").');
        const prompt = typeof args.prompt === 'string' ? args.prompt.trim() : '';
        if (!prompt) throw new Error('prompt is required and cannot be empty.');
        const title = typeof args.title === 'string' && args.title.trim() ? args.title.trim() : undefined;
        const model = typeof args.model === 'string' && args.model.trim() ? args.model.trim() : undefined;
        const mode = typeof args.mode === 'string' && args.mode.trim() ? args.mode.trim() : undefined;
        const thinking = typeof args.thinking === 'string' && args.thinking.trim() ? args.thinking.trim() : undefined;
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
          recordLineage(caller, 'acp', 'local', session.sessionId);
          const route = threadRoute('acp', 'local', session.sessionId);
          if (!shouldWait) {
            return { harness: actualHarness, hostId: 'local', threadId: session.sessionId, title: session.title, cwd: session.cwd, route, status: 'running' };
          }
          const waited = await waitTargets([{ engine: 'acp', harness: actualHarness, harnessId: actualHarness, hostId: 'local', threadId: session.sessionId }], timeoutMs, signal);
          return { title: session.title, cwd: session.cwd, ...waited.results[0], timedOut: waited.timedOut };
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
        await connection.request('turn/start', {
          threadId: thread.id,
          input: [{ type: 'text', text: prompt }],
          ...(model ? { model } : {}),
          ...(thinking ? { effort: thinking } : {}),
        }, { mutating: true });
        recordLineage(caller, 'codex', hostId, thread.id);
        const route = threadRoute('codex', hostId, thread.id);
        if (!shouldWait) {
          return { harness: 'codex', hostId, threadId: thread.id, title: title ?? thread.name ?? thread.id, cwd, route, status: 'running' };
        }
        const waited = await waitTargets([{ engine: 'codex', harness: 'codex', hostId, threadId: thread.id }], timeoutMs, signal);
        return { title: title ?? thread.name ?? thread.id, cwd, ...waited.results[0], timedOut: waited.timedOut };
      }

      case 'yard_send_message': {
        const threadId = typeof args.threadId === 'string' ? args.threadId.trim() : '';
        if (!threadId) throw new Error('threadId is required.');
        const prompt = typeof args.prompt === 'string' ? args.prompt.trim() : '';
        if (!prompt) throw new Error('prompt is required and cannot be empty.');
        const resolved = resolveTargetHarness(threadId, args.harness, args.engine, args.harnessId);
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
          return { ...waited.results[0], timedOut: waited.timedOut };
        }

        const connection = await options.connectionFor(hostId);
        const { thread } = await connection.request<{ thread: AppServerThread }>('thread/read', { threadId, includeTurns: false }, { timeoutMs: 15_000 });
        if (thread.status.type === 'notLoaded') {
          const config = await options.configFor(hostId, thread.cwd || options.defaultWorkspace);
          await connection.request('thread/resume', { threadId, config }, { mutating: true });
        }
        const model = typeof args.model === 'string' && args.model.trim() ? args.model.trim() : undefined;
        const thinking = typeof args.thinking === 'string' && args.thinking.trim() ? args.thinking.trim() : undefined;
        await connection.request('turn/start', {
          threadId,
          input: [{ type: 'text', text: prompt }],
          ...(model ? { model } : {}),
          ...(thinking ? { effort: thinking } : {}),
        }, { mutating: true });
        const route = threadRoute('codex', hostId, threadId);
        if (!shouldWait) return { harness: 'codex', hostId, threadId, route, status: 'running' };
        const waited = await waitTargets([{ engine: 'codex', harness: 'codex', hostId, threadId }], timeoutMs, signal);
        return { ...waited.results[0], timedOut: waited.timedOut };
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
          const resolved = resolveTargetHarness(threadId, obj.harness, obj.engine, obj.harnessId);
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
        const resolved = resolveTargetHarness(threadId, args.harness, args.engine, args.harnessId);
        const hostId = resolved.engine === 'acp' ? 'local' : (typeof args.hostId === 'string' && args.hostId.trim() ? args.hostId.trim() : 'local');
        const turnLimit = clampInt(args.turnLimit, 3, 1, 20);
        const includeTools = args.includeTools === true;
        const maxChars = clampInt(args.maxChars, DEFAULT_READ_CHARS, 500, MAX_READ_CHARS);
        return resolved.engine === 'acp'
          ? await readAcpThread(threadId, turnLimit, includeTools, maxChars, resolved.harnessId)
          : await readCodexThread(threadId, hostId, turnLimit, includeTools, maxChars);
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
        const resolved = resolveTargetHarness(threadId, args.harness, args.engine, args.harnessId);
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
          await connection.request('thread/archive', { threadId }, { mutating: true });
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
        reply(id, { result: { tools: YARD_MCP_TOOLS } });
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

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(socketPath, () => { server.off('error', rejectListen); resolveListen(); });
  });
  await chmod(socketPath, 0o600);

  return {
    socketPath,
    stdioEntryPath,
    codexConfig: yardMcpCodexConfig(stdioEntryPath, socketPath),
    acpMcpServers(sessionId?: string): AcpMcpServerSpec[] {
      return [{
        name: 'yard',
        command: process.execPath,
        args: [stdioEntryPath],
        env: [
          { name: 'YARD_MCP_SOCKET', value: socketPath },
          { name: 'YARD_CALLER_ENGINE', value: 'acp' },
          ...(sessionId ? [{ name: 'YARD_CALLER_THREAD_ID', value: sessionId }] : []),
        ],
      }];
    },
    callTool,
    async close() {
      closing = true;
      for (const socket of clients) socket.destroy();
      clients.clear();
      await new Promise<void>(done => server.close(() => done()));
      await rm(socketPath, { force: true }).catch(() => {});
    },
  };
}
