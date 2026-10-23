import { EventEmitter } from 'node:events';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { join } from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';

export const NO_REPLY = Symbol('intentionally missing RPC response');

export function agentItem(id, text) {
  return { id, type: 'agentMessage', text, phase: null, memoryCitation: null, delivery: null, questions: null };
}

export function fixtureTurn(id, items = [], status = 'completed') {
  return { id, rootTurnId: id, items, itemsView: 'full', status, error: null,
    startedAt: null, completedAt: null, durationMs: null };
}

export function itemEntry(turnId, item) {
  return { turnId, item, startedAtMs: null, completedAtMs: null };
}

export function commandItem(id, aggregatedOutput, cwd) {
  return { id, type: 'commandExecution', pluginId: null, scriptPath: null, command: 'fixture-command', cwd,
    processId: null, source: 'agent', status: 'completed', commandActions: [], aggregatedOutput, exitCode: 0, durationMs: 1 };
}

export function fixtureThread(id, cwd, overrides = {}) {
  return { id, sessionId: id, forkedFromId: null, parentThreadId: null, preview: '', ephemeral: false,
    section: null, sectionEnteredAt: null, projectId: null, historyMode: 'paginated', modelProvider: 'fixture',
    model: 'fixture-model', reasoningEffort: null, name: null, cwd,
    createdAt: 1_700_000_000, updatedAt: 1_700_000_000, recencyAt: null,
    status: { type: 'idle' }, path: null, cliVersion: 'fixture', originator: null, source: 'appServer',
    threadSource: null, agentNickname: null, agentRole: null, gitInfo: null, turns: [], ...overrides };
}

/** A disposable protocol peer; it never opens a real Codex socket or session. */
export async function createFakeCodex(root) {
  const server = createServer();
  const webSockets = new WebSocketServer({ server });
  const emitter = new EventEmitter();
  const messages = [];
  const handlers = new Map();
  const threads = new Map();
  const archived = new Set();
  const socketPath = join(root, 'codex.sock');
  let nextThread = 0;
  let nextTurn = 0;
  let client;

  function send(message, socket = client) {
    if (socket?.readyState !== WebSocket.OPEN) throw new Error('Fixture client is disconnected');
    socket.send(JSON.stringify(message));
  }

  function defaultResult(method, params) {
    switch (method) {
      case 'initialize': return { userAgent: 'disposable-codex-fixture' };
      case 'model/list': return { data: [{ id: 'fixture-id', model: 'fixture-model', displayName: 'Fixture model', isDefault: true,
        supportedReasoningEfforts: [{ reasoningEffort: 'low', description: 'Low' }, { reasoningEffort: 'high', description: 'High' }] }] };
      case 'account/read': return { account: null, requiresOpenaiAuth: false };
      case 'configRequirements/read': return { requirements: null };
      case 'config/read': return { config: { model: 'fixture-model', model_provider: 'fixture', model_reasoning_effort: 'high',
        approval_policy: 'never', sandbox_mode: 'danger-full-access', service_tier: null }, origins: {}, layers: null };
      case 'mcpServerStatus/list': return { data: [], nextCursor: null };
      case 'thread/start': {
        const id = `fixture-thread-${++nextThread}`;
        const thread = fixtureThread(id, params.cwd, { model: params.model || 'fixture-model',
          reasoningEffort: params.config?.model_reasoning_effort || 'high',
          createdAt: 1_700_000_000 + nextThread, updatedAt: 1_700_000_000 + nextThread });
        threads.set(thread.id, thread);
        return { thread, model: thread.model, modelProvider: 'fixture', reasoningEffort: thread.reasoningEffort,
          approvalPolicy: 'never', sandbox: { type: 'dangerFullAccess' }, serviceTier: null };
      }
      case 'thread/list': {
        const candidates = [...threads.values()].filter(thread => {
          const cwdMatches = !params.cwd || (Array.isArray(params.cwd) ? params.cwd.includes(thread.cwd) : thread.cwd === params.cwd);
          const source = typeof thread.source === 'string' ? thread.source : 'subAgent';
          const searchMatches = !params.searchTerm || [thread.name, thread.preview].some(value => value?.includes(params.searchTerm));
          return cwdMatches && searchMatches && archived.has(thread.id) === (params.archived === true) &&
            (!params.sourceKinds?.length || params.sourceKinds.includes(source));
        }).sort((a, b) => {
          const key = params.sortKey === 'created_at' ? 'createdAt' : 'updatedAt';
          return (b[key] - a[key]) * (params.sortDirection === 'asc' ? -1 : 1);
        });
        const offset = Number(params.cursor || 0);
        const end = offset + (params.limit || 50);
        return { data: candidates.slice(offset, end).map(thread => ({ ...thread, turns: [] })),
          nextCursor: end < candidates.length ? String(end) : null, backwardsCursor: null };
      }
      case 'thread/resume':
      case 'thread/read': {
        const thread = threads.get(params.threadId);
        if (!thread) {
          const error = new Error('Thread not found');
          error.code = -32600;
          throw error;
        }
        if (method === 'thread/resume' && archived.has(thread.id)) {
          const error = new Error('Cannot resume an archived thread');
          error.code = -32600;
          throw error;
        }
        return { thread: { ...thread, turns: [] } };
      }
      case 'thread/name/set': {
        const thread = threads.get(params.threadId);
        if (!thread) {
          const error = new Error('Thread not found');
          error.code = -32600;
          throw error;
        }
        thread.name = params.name;
        for (const socket of webSockets.clients) {
          if (socket.readyState === WebSocket.OPEN) send({ method: 'thread/name/updated',
            params: { threadId: thread.id, threadName: thread.name } }, socket);
        }
        return {};
      }
      case 'thread/archive':
      case 'thread/unarchive': {
        const thread = threads.get(params.threadId);
        if (!thread) {
          const error = new Error('Thread not found');
          error.code = -32600;
          throw error;
        }
        const archive = method === 'thread/archive';
        if (archive) archived.add(thread.id);
        else archived.delete(thread.id);
        for (const socket of webSockets.clients) {
          if (socket.readyState === WebSocket.OPEN) send({ method: archive ? 'thread/archived' : 'thread/unarchived',
            params: { threadId: thread.id } }, socket);
        }
        return archive ? {} : { thread: { ...thread, turns: [] } };
      }
      case 'thread/turns/list': return {
        data: [...(threads.get(params.threadId)?.turns || [])].reverse().map(turn => params.itemsView === 'summary'
          ? { ...turn, items: [], itemsView: 'summary' } : turn),
        nextCursor: null, backwardsCursor: null,
      };
      case 'thread/items/list': {
        const turn = threads.get(params.threadId)?.turns.find(turn => turn.id === params.turnId);
        const items = [...(turn?.items || [])];
        if (params.sortDirection === 'desc') items.reverse();
        return { data: items.map(item => itemEntry(params.turnId, item)), nextCursor: null, backwardsCursor: null };
      }
      case 'turn/start': {
        const turn = fixtureTurn(`fixture-turn-${++nextTurn}`, [
          { id: `fixture-input-${nextTurn}`, type: 'userMessage', clientId: params.clientUserMessageId || null, content: params.input },
        ], 'inProgress');
        const thread = threads.get(params.threadId);
        thread.turns.push(turn);
        thread.status = { type: 'active', activeFlags: [] };
        return { turn };
      }
      case 'turn/steer': return { turnId: params.expectedTurnId };
      case 'turn/interrupt': {
        const thread = threads.get(params.threadId);
        if (thread) {
          thread.status = { type: 'idle' };
          const turn = thread.turns.find(turn => turn.id === params.turnId);
          if (turn) turn.status = 'interrupted';
        }
        return {};
      }
      default: throw new Error(`Unexpected fixture RPC: ${method}`);
    }
  }

  webSockets.on('connection', socket => {
    client = socket;
    socket.on('message', data => {
      const message = JSON.parse(String(data));
      messages.push(message);
      emitter.emit('message');
      if (!message.method || message.id == null) return;
      Promise.resolve().then(async () => {
        const handler = handlers.get(message.method);
        const result = handler
          ? await handler(message.params || {}, { message, socket, send: value => send(value, socket) })
          : defaultResult(message.method, message.params || {});
        if (result !== NO_REPLY && socket.readyState === WebSocket.OPEN) send({ id: message.id, result }, socket);
      }).catch(error => {
        if (socket.readyState === WebSocket.OPEN) send({ id: message.id, error: { code: error.code ?? -32603, message: error.message } }, socket);
      });
    });
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(socketPath, resolve);
  });

  function waitFor(predicate, timeout = 3_000) {
    const found = messages.find(predicate);
    if (found) return Promise.resolve(found);
    return new Promise((resolve, reject) => {
      const cleanup = () => { clearTimeout(timer); emitter.off('message', check); };
      const check = () => {
        const value = messages.find(predicate);
        if (value) { cleanup(); resolve(value); }
      };
      const timer = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for fixture protocol message')); }, timeout);
      emitter.on('message', check);
    });
  }

  return {
    socketPath, messages, handlers, threads, archived, send, defaultResult,
    calls(method) { return messages.filter(message => message.method === method && message.id != null); },
    waitFor,
    async waitForCall(method, count = 1) {
      let value;
      await waitFor(() => { value = messages.filter(message => message.method === method && message.id != null)[count - 1]; return Boolean(value); });
      return value;
    },
    disconnect() { client?.terminate(); },
    async close() {
      const closed = once(webSockets, 'close');
      for (const socket of webSockets.clients) socket.terminate();
      webSockets.close();
      await closed;
      await new Promise(resolve => server.close(resolve));
    },
  };
}
