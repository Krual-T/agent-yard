import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AcpPermissionPolicy, AcpPromptAttachment } from '@agent-yard/agent-core';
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

export async function handleAcpHttp(
  service: AcpService,
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  path: string,
): Promise<void> {
  const method = request.method ?? 'GET';
  try {
    if (path === '/api/acp/status' && method === 'GET') {
      sendJson(response, 200, await service.status());
      return;
    }

    if (path === '/api/acp/sessions' && method === 'GET') {
      const cwd = url.searchParams.get('cwd')?.trim() || undefined;
      sendJson(response, 200, await service.listSessions(cwd));
      return;
    }

    if (path === '/api/acp/sessions' && method === 'POST') {
      const body = await readJsonBody(request);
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

    const sessionMatch = /^\/api\/acp\/sessions\/([^/]+)(?:\/([a-z-]+))?$/.exec(path);
    if (!sessionMatch) {
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }
    const sessionId = decodeURIComponent(sessionMatch[1]!);
    const action = sessionMatch[2];

    if (!action && method === 'GET') {
      const session = service.getSession(sessionId);
      if (!session) { sendJson(response, 404, { error: 'ACP session not found.' }); return; }
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'events' && method === 'GET') {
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
      });
      const heartbeat = setInterval(() => {
        if (!response.writableEnded) response.write(': ping\n\n');
      }, 20_000);
      request.on('close', () => {
        clearInterval(heartbeat);
        unsubscribe();
      });
      return;
    }

    if (action === 'load' && method === 'POST') {
      const body = await readJsonBody(request);
      const cwd = typeof body.cwd === 'string' ? body.cwd : undefined;
      const session = await service.loadSession(sessionId, cwd);
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'prompt' && method === 'POST') {
      const body = await readJsonBody(request);
      const text = typeof body.text === 'string' ? body.text : '';
      const attachments = Array.isArray(body.attachments) ? body.attachments as AcpPromptAttachment[] : undefined;
      sendJson(response, 200, await service.sendPrompt(sessionId, text, attachments));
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
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'mode' && method === 'POST') {
      const body = await readJsonBody(request);
      const modeId = typeof body.modeId === 'string' ? body.modeId : '';
      if (!modeId) { sendJson(response, 400, { error: 'modeId is required.' }); return; }
      const session = await service.setMode(sessionId, modeId);
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'config' && method === 'POST') {
      const body = await readJsonBody(request);
      const configId = typeof body.configId === 'string' ? body.configId : '';
      const value = typeof body.value === 'string' ? body.value : '';
      if (!configId || !value) { sendJson(response, 400, { error: 'configId and value are required.' }); return; }
      const session = await service.setConfigOption(sessionId, configId, value);
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'permission-policy' && method === 'POST') {
      const body = await readJsonBody(request);
      const policy = body.policy === 'ask' || body.policy === 'accept-edits' || body.policy === 'full-access' ? body.policy : null;
      if (!policy) { sendJson(response, 400, { error: 'policy must be ask, accept-edits, or full-access.' }); return; }
      const session = await service.setPermissionPolicy(sessionId, policy);
      sendJson(response, 200, { session });
      return;
    }

    if (action === 'plan' && method === 'POST') {
      const body = await readJsonBody(request);
      const enabled = body.enabled === true;
      const session = await service.setPlanMode(sessionId, enabled);
      sendJson(response, 200, { session });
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
      sendJson(response, 200, service.respondPermission(sessionId, requestId, optionId));
      return;
    }

    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    sendJson(response, 500, { error: error instanceof Error ? error.message : String(error) });
  }
}
