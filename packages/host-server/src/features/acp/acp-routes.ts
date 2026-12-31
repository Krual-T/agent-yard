import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AcpFollowUpMode, AcpPermissionPolicy, AcpPromptAttachment } from '@agent-yard/agent-core';
import { searchWorkspaceFiles } from './acp-file-search.ts';
import { AcpHarnessRegistry, isExecutableAvailable } from './acp-registry.ts';
import type { AcpService } from './acp-service.ts';

const MAX_BODY_BYTES = 20 * 1024 * 1024;

async function readJsonBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > MAX_BODY_BYTES) throw new Error('Request body too large.');
    chunks.push(buf);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {};
}

function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(body));
}

function resolveService(target: AcpHarnessRegistry | AcpService, harnessId?: string): AcpService {
  if (target instanceof AcpHarnessRegistry) return target.get(harnessId);
  return target;
}

function resolveSessionService(target: AcpHarnessRegistry | AcpService, sessionId: string, hintHarnessId?: string): AcpService {
  if (target instanceof AcpHarnessRegistry) return target.serviceForSession(sessionId, hintHarnessId);
  return target;
}

export async function handleAcpHttp(
  target: AcpHarnessRegistry | AcpService,
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  path: string,
): Promise<void> {
  const method = request.method ?? 'GET';
  try {
    if (path === '/api/acp/harnesses' && method === 'GET') {
      if (target instanceof AcpHarnessRegistry) {
        sendJson(response, 200, {
          defaultHarnessId: target.defaultHarnessId,
          defaultCwd: target.defaultCwd,
          harnesses: target.listHarnesses(),
        });
      } else {
        const catalog = target.store.getCatalog(target.harnessId);
        const running = target.process.isRunning;
        const available = running || isExecutableAvailable(target.process.bin, target.process.env);
        sendJson(response, 200, {
          defaultHarnessId: target.harnessId,
          defaultCwd: target.defaultCwd,
          harnesses: [{
            id: target.harnessId,
            label: target.harnessLabel,
            bin: target.process.bin,
            args: target.process.args,
            available,
            running,
            builtIn: true,
            agentInfo: target.process.initializeResult?.agentInfo ?? null,
            models: catalog?.models ?? [],
            defaultModelId: catalog?.defaultModelId ?? null,
            modes: catalog?.modes ?? [],
            defaultModeId: catalog?.defaultModeId ?? null,
            configOptions: catalog?.configOptions ?? [],
            commands: catalog?.commands ?? [],
          }],
        });
      }
      return;
    }

    if (path === '/api/acp/files' && method === 'GET') {
      const cwd = url.searchParams.get('cwd')?.trim() || target.defaultCwd;
      const query = url.searchParams.get('query') ?? '';
      const rawLimit = Number(url.searchParams.get('limit') ?? '25');
      const files = await searchWorkspaceFiles(cwd, query, Number.isFinite(rawLimit) ? rawLimit : 25);
      sendJson(response, 200, { cwd, files });
      return;
    }

    if (path === '/api/acp/sessions/read-all' && method === 'POST') {
      const body = await readJsonBody(request);
      const sessionIds = body.sessionIds === undefined
        ? undefined
        : Array.isArray(body.sessionIds)
          ? body.sessionIds.filter((id): id is string => typeof id === 'string')
          : undefined;
      const harnessId = typeof body.harnessId === 'string' && body.harnessId.trim()
        ? body.harnessId.trim()
        : url.searchParams.get('harnessId')?.trim() || undefined;
      const result = target instanceof AcpHarnessRegistry
        ? target.markSessionsRead({ sessionIds, harnessId })
        : (() => {
          const updatedSessionIds = target.markSessionsRead(sessionIds);
          return { updated: updatedSessionIds.length, sessionIds: updatedSessionIds };
        })();
      sendJson(response, 200, result);
      return;
    }

    if (path === '/api/acp/status' && method === 'GET') {
      const harnessId = url.searchParams.get('harnessId')?.trim() || undefined;
      const service = resolveService(target, harnessId);
      const status = await service.status();
      if (target instanceof AcpHarnessRegistry) {
        sendJson(response, 200, {
          ...status,acpDaemon:await target.getDaemonStatus(),
          defaultHarnessId: target.defaultHarnessId,
          harnesses: target.listHarnesses(),
        });
      } else {
        sendJson(response, 200, status);
      }
      return;
    }

    if (path === '/api/acp/sessions' && method === 'GET') {
      const cwd = url.searchParams.get('cwd')?.trim() || undefined;
      const harnessId = url.searchParams.get('harnessId')?.trim() || undefined;
      const service = resolveService(target, harnessId);
      sendJson(response, 200, await service.listSessions(cwd));
      return;
    }

    if (path === '/api/acp/sessions' && method === 'POST') {
      const body = await readJsonBody(request);
      const harnessId = typeof body.harnessId === 'string' && body.harnessId.trim() ? body.harnessId.trim() : undefined;
      const service = resolveService(target, harnessId);
      const cwd = typeof body.cwd === 'string' ? body.cwd : undefined;
      const modelId = typeof body.modelId === 'string' && body.modelId ? body.modelId : undefined;
      const thoughtLevel = typeof body.thoughtLevel === 'string' && body.thoughtLevel ? body.thoughtLevel : undefined;
      const modeId = typeof body.modeId === 'string' && body.modeId ? body.modeId : undefined;
      const permissionPolicy: AcpPermissionPolicy | undefined = body.permissionPolicy === 'ask' || body.permissionPolicy === 'accept-edits' || body.permissionPolicy === 'full-access'
        ? body.permissionPolicy : undefined;
      const planMode = typeof body.planMode === 'boolean' ? body.planMode : undefined;
      const prompt = typeof body.prompt === 'string' && body.prompt.trim() ? body.prompt : undefined;
      const attachments = Array.isArray(body.attachments) ? body.attachments as AcpPromptAttachment[] : undefined;
      const title = typeof body.title === 'string' && body.title.trim() ? body.title : undefined;
      const projectId = body.projectId === null || typeof body.projectId === 'string' ? body.projectId : undefined;
      const session = await service.createSession({
        cwd, modelId, thoughtLevel, modeId, permissionPolicy, planMode, prompt, attachments, title, projectId,
      });
      sendJson(response, 200, { session });
      return;
    }

    const queueMatch = /^\/api\/acp\/sessions\/([^/]+)\/queue(?:\/([^/]+)(?:\/(send))?)?$/.exec(path);
    if (queueMatch) {
      const sessionId = decodeURIComponent(queueMatch[1]!);
      const itemSegment = queueMatch[2] ? decodeURIComponent(queueMatch[2]) : undefined;
      const queueSubAction = queueMatch[3];
      const queryHarnessId = url.searchParams.get('harnessId')?.trim() || undefined;
      const service = resolveSessionService(target, sessionId, queryHarnessId);

      if (itemSegment === 'reorder' && !queueSubAction && method === 'POST') {
        const body = await readJsonBody(request);
        const ids = Array.isArray(body.ids) ? body.ids.filter((id): id is string => typeof id === 'string') : [];
        sendJson(response, 200, await service.reorderQueuedPrompts(sessionId, ids));
        return;
      }
      if (itemSegment && queueSubAction === 'send' && method === 'POST') {
        sendJson(response, 200, await service.sendQueuedPrompt(sessionId, itemSegment));
        return;
      }
      if (itemSegment && !queueSubAction && method === 'DELETE') {
        sendJson(response, 200, await service.deleteQueuedPrompt(sessionId, itemSegment));
        return;
      }
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }

    const turnItemsMatch = /^\/api\/acp\/sessions\/([^/]+)\/turns\/([^/]+)\/items$/.exec(path);
    if (turnItemsMatch && method === 'GET') {
      const sessionId = decodeURIComponent(turnItemsMatch[1]!);
      const turnId = decodeURIComponent(turnItemsMatch[2]!);
      const queryHarnessId = url.searchParams.get('harnessId')?.trim() || undefined;
      const service = resolveSessionService(target, sessionId, queryHarnessId);
      if (!service.getSessionMeta(sessionId)) {
        await service.loadSessionView(sessionId);
      }
      const adapted = service.getTurnActivity(sessionId, turnId);
      if (!adapted) {
        sendJson(response, 404, { error: 'ACP turn not found.' });
        return;
      }
      sendJson(response, 200, {
        turnId,
        items: adapted.turn.items,
        permissions: adapted.permissions,
        errors: adapted.errors,
      });
      return;
    }

    const sessionMatch = /^\/api\/acp\/sessions\/([^/]+)(?:\/([a-z-]+))?$/.exec(path);
    if (!sessionMatch) {
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }
    const sessionId = decodeURIComponent(sessionMatch[1]!);
    const action = sessionMatch[2];
    const queryHarnessId = url.searchParams.get('harnessId')?.trim() || undefined;
    const viewParam = url.searchParams.get('view')?.trim() || undefined;

    if (!action && method === 'GET') {
      const service = resolveSessionService(target, sessionId, queryHarnessId);
      if (viewParam === 'summary') {
        const session = service.getSessionView(sessionId);
        if (!session) { sendJson(response, 404, { error: 'ACP session not found.' }); return; }
        sendJson(response, 200, { session });
        return;
      }
      if (viewParam === 'meta') {
        const meta = service.getSessionMeta(sessionId);
        if (!meta) { sendJson(response, 404, { error: 'ACP session not found.' }); return; }
        sendJson(response, 200, { meta });
        return;
      }
      const session = service.getSession(sessionId);
      if (!session) { sendJson(response, 404, { error: 'ACP session not found.' }); return; }
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'events' && method === 'GET') {
      const service = resolveSessionService(target, sessionId, queryHarnessId);
      const skipInitialSnapshot = url.searchParams.get('snapshot') === 'none';
      response.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      });
      response.write(': connected\n\n');
      const unsubscribe = service.subscribe(sessionId, payload => {
        if (!response.writableEnded) {
          response.write(`data: ${JSON.stringify(payload)}\n\n`);
        }
      }, { skipInitialSnapshot,afterSeq:url.searchParams.has('afterSeq')?Number(url.searchParams.get('afterSeq')):undefined });
      const heartbeat = setInterval(() => {
        if (!response.writableEnded) response.write(': ping\n\n');
      }, 20_000);
      heartbeat.unref();
      const cleanup = () => {
        request.off('close', cleanup);
        response.off('close', cleanup);
        clearInterval(heartbeat);
        unsubscribe();
      };
      request.once('close', cleanup);
      response.once('close', cleanup);
      return;
    }

    if (action === 'load' && method === 'POST') {
      const body = await readJsonBody(request);
      const bodyHarnessId = typeof body.harnessId === 'string' && body.harnessId.trim() ? body.harnessId.trim() : queryHarnessId;
      const service = resolveSessionService(target, sessionId, bodyHarnessId);
      const cwd = typeof body.cwd === 'string' ? body.cwd : undefined;
      const requestedView = viewParam ?? (typeof body.view === 'string' ? body.view.trim() : undefined);
      const refresh = url.searchParams.get('refresh') === '1' || url.searchParams.get('refresh') === 'true' || body.refresh === true;
      if (requestedView === 'summary') {
        const session = await service.loadSessionView(sessionId, cwd, { refresh });
        sendJson(response, 200, { session });
        return;
      }
      const session = await service.loadSession(sessionId, cwd, { refresh });
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'sidechats' && method === 'GET') {
      const service = resolveSessionService(target, sessionId, queryHarnessId);
      sendJson(response, 200, { sessions: service.listSidechats(sessionId) });
      return;
    }

    if (action === 'fork' && method === 'POST') {
      const body = await readJsonBody(request);
      const bodyHarnessId = typeof body.harnessId === 'string' && body.harnessId.trim() ? body.harnessId.trim() : queryHarnessId;
      const service = resolveSessionService(target, sessionId, bodyHarnessId);
      const cwd = typeof body.cwd === 'string' && body.cwd.trim() ? body.cwd.trim() : undefined;
      const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : undefined;
      const projectId = body.projectId === null || typeof body.projectId === 'string' ? body.projectId : undefined;
      const sidechat = body.sidechat === true;
      const modelId = typeof body.modelId === 'string' && body.modelId.trim() ? body.modelId.trim() : undefined;
      const thoughtLevel = typeof body.thoughtLevel === 'string' && body.thoughtLevel.trim() ? body.thoughtLevel.trim() : undefined;
      const permissionPolicy: AcpPermissionPolicy | undefined = body.permissionPolicy === 'ask'
        || body.permissionPolicy === 'accept-edits' || body.permissionPolicy === 'full-access'
        ? body.permissionPolicy : undefined;
      const planMode = typeof body.planMode === 'boolean' ? body.planMode : undefined;
      sendJson(response, 200, {
        session: await service.forkSession(sessionId, {
          cwd, title, projectId, sidechat, modelId, thoughtLevel, permissionPolicy, planMode,
        }),
      });
      return;
    }

    if (action === 'question' && method === 'POST') {
      try {
        const body = await readJsonBody(request);
        const harnessId = typeof body.harnessId === 'string' ? body.harnessId.trim() || queryHarnessId : queryHarnessId;
        const service = resolveSessionService(target, sessionId, harnessId);
        const toolCallId = typeof body.toolCallId === 'string' ? body.toolCallId.trim() : '';
        if (!toolCallId) throw new Error('toolCallId is required.');
        if (!body.answers || typeof body.answers !== 'object' || Array.isArray(body.answers)) throw new Error('answers is required.');
        sendJson(response, 200, await service.answerQuestion(sessionId, toolCallId, body.answers as Record<string, string[] | { answers: string[] }>));
      } catch (error) {
        sendJson(response, 400, { error: error instanceof Error ? error.message : String(error) });
      }
      return;
    }

    if (action === 'read' && method === 'POST') {
      const body = await readJsonBody(request);
      const bodyHarnessId = typeof body.harnessId === 'string' && body.harnessId.trim() ? body.harnessId.trim() : queryHarnessId;
      const service = resolveSessionService(target, sessionId, bodyHarnessId);
      const unread = body.unread === true;
      sendJson(response, 200, { session: service.setReadState(sessionId, unread) });
      return;
    }

    if ((!action && method === 'DELETE') || (action === 'delete' && method === 'POST')) {
      const service = resolveSessionService(target, sessionId, queryHarnessId);
      sendJson(response, 200, await service.deleteSession(sessionId));
      return;
    }

    const service = resolveSessionService(target, sessionId, queryHarnessId);

    if (action === 'prompt' && method === 'POST') {
      const body = await readJsonBody(request);
      const text = typeof body.text === 'string' ? body.text : '';
      const attachments = Array.isArray(body.attachments) ? body.attachments as AcpPromptAttachment[] : undefined;
      const mode: AcpFollowUpMode | undefined = body.mode === 'queue' || body.mode === 'steer' ? body.mode : undefined;
      sendJson(response, 200, await service.sendPrompt(sessionId, text, attachments, mode ? { mode } : undefined));
      return;
    }

    if (action === 'cancel' && method === 'POST') {
      sendJson(response, 200, await service.cancelTurn(sessionId));
      return;
    }

    if (action === 'model' && method === 'POST') {
      const body = await readJsonBody(request);
      const modelId = typeof body.modelId === 'string' ? body.modelId : '';
      if (!modelId) { sendJson(response, 400, { error: 'modelId is required.' }); return; }
      const session = await service.setModel(sessionId, modelId);
      sendJson(response, 200, viewParam === 'meta' ? { meta: service.getSessionMeta(sessionId) } : { session });
      return;
    }

    if (action === 'mode' && method === 'POST') {
      const body = await readJsonBody(request);
      const modeId = typeof body.modeId === 'string' ? body.modeId : '';
      if (!modeId) { sendJson(response, 400, { error: 'modeId is required.' }); return; }
      const session = await service.setMode(sessionId, modeId);
      sendJson(response, 200, viewParam === 'meta' ? { meta: service.getSessionMeta(sessionId) } : { session });
      return;
    }

    if (action === 'config' && method === 'POST') {
      const body = await readJsonBody(request);
      const configId = typeof body.configId === 'string' ? body.configId : '';
      const value = typeof body.value === 'string' ? body.value : '';
      if (!configId || !value) { sendJson(response, 400, { error: 'configId and value are required.' }); return; }
      const session = await service.setConfigOption(sessionId, configId, value);
      sendJson(response, 200, viewParam === 'meta' ? { meta: service.getSessionMeta(sessionId) } : { session });
      return;
    }

    if (action === 'permission-policy' && method === 'POST') {
      const body = await readJsonBody(request);
      const policy = body.policy === 'ask' || body.policy === 'accept-edits' || body.policy === 'full-access' ? body.policy : null;
      if (!policy) { sendJson(response, 400, { error: 'policy must be ask, accept-edits, or full-access.' }); return; }
      const session = await service.setPermissionPolicy(sessionId, policy);
      sendJson(response, 200, viewParam === 'meta' ? { meta: service.getSessionMeta(sessionId) } : { session });
      return;
    }

    if (action === 'plan' && method === 'POST') {
      const body = await readJsonBody(request);
      const enabled = body.enabled === true;
      const session = await service.setPlanMode(sessionId, enabled);
      sendJson(response, 200, viewParam === 'meta' ? { meta: service.getSessionMeta(sessionId) } : { session });
      return;
    }

    if (action === 'title' && method === 'POST') {
      const body = await readJsonBody(request);
      const title = typeof body.title === 'string' ? body.title : '';
      if (!title.trim()) { sendJson(response, 400, { error: 'title is required.' }); return; }
      sendJson(response, 200, { session: service.renameSession(sessionId, title) });
      return;
    }

    if (action === 'pin' && method === 'POST') {
      const body = await readJsonBody(request);
      const pinned = body.pinned === true;
      sendJson(response, 200, { session: service.setPinned(sessionId, pinned) });
      return;
    }

    if (action === 'archive' && method === 'POST') {
      const body = await readJsonBody(request);
      const archived = body.archived !== false;
      const stop = body.stop === true;
      sendJson(response, 200, { session: await service.setArchived(sessionId, archived, { stop }) });
      return;
    }

    if (action === 'project' && method === 'POST') {
      const body = await readJsonBody(request);
      const projectId = body.projectId === null ? null : typeof body.projectId === 'string' ? body.projectId : undefined;
      if (projectId === undefined) { sendJson(response, 400, { error: 'projectId must be a string or null.' }); return; }
      sendJson(response, 200, { session: service.setProject(sessionId, projectId) });
      return;
    }

    if (action === 'permission' && method === 'POST') {
      const body = await readJsonBody(request);
      const requestId = typeof body.requestId === 'string' ? body.requestId : '';
      const optionId = typeof body.optionId === 'string' ? body.optionId : null;
      if (!requestId) { sendJson(response, 400, { error: 'requestId is required.' }); return; }
      sendJson(response, 200, await service.respondPermission(sessionId, requestId, optionId));
      return;
    }

    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    sendJson(response, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}
