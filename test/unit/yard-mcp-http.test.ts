import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { createServer as createNetServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import {
  createYardMcpHttpServer,
  parseMergeSpecs,
  parseMountSpecs,
  revokeAllTokens,
  rotateOwnerPasscode,
  rotateStaticClient,
} from '../../packages/host-server/src/tools/yard-mcp-http.ts';

function pkcePair() {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
}

function extractRequestId(html: string): string {
  const match = /name="request_id"\s+value="([^"]+)"/.exec(html);
  assert.ok(match?.[1], 'Expected hidden request_id input in consent HTML');
  return match[1];
}

async function startFakeYardSocket(socketPath: string) {
  const calls: Array<{ method: string; params: Record<string, unknown> }> = [];
  const server = createNetServer(socket => {
    let buf = '';
    socket.setEncoding('utf8');
    socket.on('data', chunk => {
      buf += chunk;
      const nl = buf.indexOf('\n');
      if (nl < 0) return;
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) return;
      const req = JSON.parse(line) as { id: number; method: string; params: Record<string, unknown> };
      calls.push({ method: req.method, params: req.params });
      if (req.method === 'tools/list') {
        socket.write(JSON.stringify({
          jsonrpc: '2.0',
          id: req.id,
          result: { tools: [{ name: 'yard_list_projects', description: 'List projects', inputSchema: { type: 'object' } }] },
        }) + '\n');
      } else if (req.method === 'tools/call') {
        socket.write(JSON.stringify({
          jsonrpc: '2.0',
          id: req.id,
          result: { content: [{ type: 'text', text: JSON.stringify({ ok: true, tool: req.params.name, caller: req.params.caller }) }] },
        }) + '\n');
      }
    });
  });
  await new Promise<void>(resolve => server.listen(socketPath, resolve));
  return {
    calls,
    close: () => new Promise<void>(resolve => server.close(() => resolve())),
  };
}

async function freeTcpPort(): Promise<number> {
  const server = createNetServer();
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address ? address.port : 0;
  await new Promise<void>(resolve => server.close(() => resolve()));
  return port;
}

test('yard-mcp-http enforces OAuth 2.0 + PKCE and proxies Streamable HTTP MCP calls', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-mcp-http-'));
  const socketPath = join(dir, 'yard-mcp.sock');
  const statePath = join(dir, 'yard-mcp-oauth.json');
  const fakeSocket = await startFakeYardSocket(socketPath);
  const httpServer = await createYardMcpHttpServer({
    host: '127.0.0.1',
    port: 0,
    socketPath,
    statePath,
    publicOrigin: 'https://yard.example.ts.net:8443',
  });

  try {
    const base = `http://127.0.0.1:${httpServer.port}`;
    assert.equal(httpServer.credentials.created, true);
    assert.ok(httpServer.credentials.clientId.startsWith('yard_'));
    assert.ok(httpServer.credentials.clientSecret);
    assert.ok(httpServer.credentials.ownerPasscode);

    const stateStat = await stat(statePath);
    assert.equal(stateStat.mode & 0o077, 0, 'OAuth state file must be private (0600)');

    // 1. Unauthenticated /mcp returns 401 with RFC 9728 WWW-Authenticate header
    const unauth = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping' }),
    });
    assert.equal(unauth.status, 401);
    const wwwAuth = unauth.headers.get('www-authenticate') || '';
    assert.match(wwwAuth, /resource_metadata="https:\/\/yard\.example\.ts\.net:8443\/\.well-known\/oauth-protected-resource\/mcp"/);

    // 2. Discovery metadata endpoints
    const prm = await (await fetch(`${base}/.well-known/oauth-protected-resource`)).json() as Record<string, unknown>;
    assert.equal(prm.resource, 'https://yard.example.ts.net:8443/mcp');
    assert.deepEqual(prm.authorization_servers, ['https://yard.example.ts.net:8443']);

    const asm = await (await fetch(`${base}/.well-known/oauth-authorization-server`)).json() as Record<string, unknown>;
    assert.equal(asm.issuer, 'https://yard.example.ts.net:8443');
    assert.equal(asm.authorization_endpoint, 'https://yard.example.ts.net:8443/oauth/authorize');
    assert.equal(asm.token_endpoint, 'https://yard.example.ts.net:8443/oauth/token');
    assert.equal(asm.registration_endpoint, 'https://yard.example.ts.net:8443/oauth/register');

    // 3. Static client OAuth flow + PKCE S256
    const { verifier, challenge } = pkcePair();
    const redirectUri = 'https://gemini.google.com/oauth/callback';
    const authUrl = new URL(`${base}/oauth/authorize`);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('client_id', httpServer.credentials.clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('state', 'xyz-state');
    authUrl.searchParams.set('code_challenge', challenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');

    const consentRes = await fetch(authUrl);
    assert.equal(consentRes.status, 200);
    const consentHtml = await consentRes.text();
    const requestId = extractRequestId(consentHtml);

    // Wrong passcode rejected with 401
    const badPass = await fetch(`${base}/oauth/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ request_id: requestId, decision: 'approve', passcode: 'wrong-passcode' }),
      redirect: 'manual',
    });
    assert.equal(badPass.status, 401);

    // Correct passcode redirects with code + state
    const okAuth = await fetch(`${base}/oauth/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        request_id: requestId,
        decision: 'approve',
        passcode: httpServer.credentials.ownerPasscode!,
      }),
      redirect: 'manual',
    });
    assert.equal(okAuth.status, 302);
    const loc = new URL(okAuth.headers.get('location')!);
    assert.equal(loc.origin + loc.pathname, redirectUri);
    assert.equal(loc.searchParams.get('state'), 'xyz-state');
    const code = loc.searchParams.get('code');
    assert.ok(code);

    // Exchange code for tokens using client_secret_post + PKCE verifier
    const tokenRes = await fetch(`${base}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: httpServer.credentials.clientId,
        client_secret: httpServer.credentials.clientSecret!,
        code_verifier: verifier,
      }),
    });
    assert.equal(tokenRes.status, 200);
    const tokens = await tokenRes.json() as { access_token: string; refresh_token: string; token_type: string };
    assert.equal(tokens.token_type, 'Bearer');
    assert.ok(tokens.access_token);
    assert.ok(tokens.refresh_token);

    // 4. Streamable HTTP MCP calls with Bearer token
    const initRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.access_token}`,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }),
    });
    assert.equal(initRes.status, 200);
    const sessionId = initRes.headers.get('mcp-session-id');
    assert.ok(sessionId);
    const initBody = await initRes.json() as { result: { serverInfo: { name: string } } };
    assert.equal(initBody.result.serverInfo.name, 'agent-yard');

    // Notification returns 202
    const notifRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.access_token}`,
        'Mcp-Session-Id': sessionId,
      },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    });
    assert.equal(notifRes.status, 202);

    // tools/list proxies to yard-mcp.sock
    const listRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.access_token}`,
        'Mcp-Session-Id': sessionId,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json() as { result: { tools: Array<{ name: string }> } };
    assert.equal(listBody.result.tools[0]?.name, 'yard_list_projects');

    // tools/call proxies with caller.engine = external
    const callRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokens.access_token}`,
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'yard_list_projects', arguments: {} } }),
    });
    assert.equal(callRes.status, 200);
    const callBody = await callRes.json() as { result: { content: Array<{ text: string }> } };
    const parsedCall = JSON.parse(callBody.result.content[0]!.text) as { ok: boolean; tool: string; caller: { engine: string } };
    assert.equal(parsedCall.ok, true);
    assert.equal(parsedCall.tool, 'yard_list_projects');
    assert.equal(parsedCall.caller.engine, 'external');

    // 5. Refresh token rotation
    const refreshRes = await fetch(`${base}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: tokens.refresh_token,
        client_id: httpServer.credentials.clientId,
        client_secret: httpServer.credentials.clientSecret!,
      }),
    });
    assert.equal(refreshRes.status, 200);
    const refreshed = await refreshRes.json() as { access_token: string; refresh_token: string };
    assert.notEqual(refreshed.access_token, tokens.access_token);

    // Old access token invalidated after rotation
    const oldTokenCheck = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokens.access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'ping' }),
    });
    assert.equal(oldTokenCheck.status, 401);

    // 6. Revocation endpoint
    const revokeRes = await fetch(`${base}/oauth/revoke`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ token: refreshed.access_token }),
    });
    assert.equal(revokeRes.status, 200);
    const afterRevoke = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${refreshed.access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'ping' }),
    });
    assert.equal(afterRevoke.status, 401);

    // 7. Dynamic Client Registration (public client requires PKCE)
    const regRes = await fetch(`${base}/oauth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_name: 'Gemini Web',
        redirect_uris: ['https://gemini.google.com/oauth/callback'],
        token_endpoint_auth_method: 'none',
      }),
    });
    assert.equal(regRes.status, 201);
    const reg = await regRes.json() as { client_id: string };
    assert.ok(reg.client_id.startsWith('dyn_'));

    // Public dynamic client without PKCE rejected
    const noPkce = await fetch(`${base}/oauth/authorize?response_type=code&client_id=${encodeURIComponent(reg.client_id)}&redirect_uri=${encodeURIComponent(redirectUri)}`);
    assert.equal(noPkce.status, 400);

    // CLI helper functions work cleanly
    const rotatedClient = rotateStaticClient(statePath);
    assert.notEqual(rotatedClient.clientId, httpServer.credentials.clientId);
    const newPasscode = rotateOwnerPasscode(statePath);
    assert.ok(newPasscode.length >= 16);
    assert.equal(revokeAllTokens(statePath), 0);
  } finally {
    await httpServer.close();
    await fakeSocket.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('yard-mcp-http serves mounted stdio MCP servers under separate OAuth-protected paths', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-mcp-mount-'));
  const socketPath = join(dir, 'yard-mcp.sock');
  const statePath = join(dir, 'yard-mcp-oauth.json');
  const fakeStdioScript = [
    'const rl = require("node:readline").createInterface({ input: process.stdin });',
    'rl.on("line", line => {',
    '  if (!line.trim()) return;',
    '  const m = JSON.parse(line);',
    '  if (m.method === "initialize") process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "mock-mneme", version: "1.0.0" } } }) + "\\n");',
    '  else if (m.method === "tools/list") process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { tools: [{ name: "mneme_search", description: "Search", inputSchema: { type: "object" } }] } }) + "\\n");',
    '  else if (m.method === "tools/call") process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: "found:" + m.params.arguments.q }] } }) + "\\n");',
    '});',
  ].join('\n');

  const specs = parseMountSpecs(['/mneme=/usr/bin/env']);
  assert.equal(specs[0]?.path, '/mneme');

  const httpServer = await createYardMcpHttpServer({
    host: '127.0.0.1',
    port: 0,
    socketPath,
    statePath,
    publicOrigin: 'https://yard.example.ts.net',
    mcpPath: '/yard',
    stdioMounts: [{ path: '/mneme', command: process.execPath, args: ['-e', fakeStdioScript] }],
  });

  try {
    const base = `http://127.0.0.1:${httpServer.port}`;
    const unauth = await fetch(`${base}/mneme`, { method: 'HEAD' });
    assert.equal(unauth.status, 401);
    assert.match(unauth.headers.get('www-authenticate') || '', /oauth-protected-resource\/mneme/);

    const prmMneme = await (await fetch(`${base}/.well-known/oauth-protected-resource/mneme`)).json() as Record<string, unknown>;
    assert.equal(prmMneme.resource, 'https://yard.example.ts.net/mneme');

    // Authorize static client
    const { verifier, challenge } = pkcePair();
    const redirectUri = 'https://gemini.google.com/oauth/callback';
    const consentHtml = await (await fetch(
      `${base}/oauth/authorize?response_type=code&client_id=${encodeURIComponent(httpServer.credentials.clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&code_challenge=${challenge}&code_challenge_method=S256`,
    )).text();
    const requestId = extractRequestId(consentHtml);
    const approve = await fetch(`${base}/oauth/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ request_id: requestId, decision: 'approve', passcode: httpServer.credentials.ownerPasscode! }),
      redirect: 'manual',
    });
    const code = new URL(approve.headers.get('location')!).searchParams.get('code')!;
    const { access_token } = await (await fetch(`${base}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: httpServer.credentials.clientId,
        client_secret: httpServer.credentials.clientSecret!,
        code_verifier: verifier,
      }),
    })).json() as { access_token: string };

    const init = await (await fetch(`${base}/mneme`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }),
    })).json() as { result: { serverInfo: { name: string } } };
    assert.equal(init.result.serverInfo.name, 'mock-mneme');

    const list = await (await fetch(`${base}/mneme`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
    })).json() as { result: { tools: Array<{ name: string }> } };
    assert.equal(list.result.tools[0]?.name, 'mneme_search');

    const call = await (await fetch(`${base}/mneme`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'mneme_search', arguments: { q: 'tailscale' } } }),
    })).json() as { result: { content: Array<{ text: string }> } };
    assert.equal(call.result.content[0]?.text, 'found:tailscale');
  } finally {
    await httpServer.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('yard-mcp-http merges stdio MCP tools into the primary endpoint and routes calls by tool name', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-mcp-merge-'));
  const socketPath = join(dir, 'yard-mcp.sock');
  const statePath = join(dir, 'yard-mcp-oauth.json');
  const fakeSocket = await startFakeYardSocket(socketPath);
  const fakeStdioScript = [
    'const rl = require("node:readline").createInterface({ input: process.stdin });',
    'rl.on("line", line => {',
    '  if (!line.trim()) return;',
    '  const m = JSON.parse(line);',
    '  if (m.method === "initialize") process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "mock-mneme", version: "1.0.0" } } }) + "\\n");',
    '  else if (m.method === "tools/list") process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { tools: [{ name: "mneme_search", description: "Search", inputSchema: { type: "object" } }] } }) + "\\n");',
    '  else if (m.method === "tools/call") process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: m.id, result: { content: [{ type: "text", text: "merged:" + m.params.arguments.q }] } }) + "\\n");',
    '});',
  ].join('\n');

  assert.equal(parseMergeSpecs(['/usr/bin/env foo'])[0]?.command, '/usr/bin/env');

  const httpServer = await createYardMcpHttpServer({
    host: '127.0.0.1',
    port: 0,
    socketPath,
    statePath,
    publicOrigin: 'https://yard.example.ts.net',
    mcpPath: '/yard',
    stdioMerges: [{ command: process.execPath, args: ['-e', fakeStdioScript] }],
  });

  try {
    const base = `http://127.0.0.1:${httpServer.port}`;
    const { verifier, challenge } = pkcePair();
    const redirectUri = 'https://gemini.google.com/oauth/callback';
    const consentHtml = await (await fetch(
      `${base}/oauth/authorize?response_type=code&client_id=${encodeURIComponent(httpServer.credentials.clientId)}&redirect_uri=${encodeURIComponent(redirectUri)}&code_challenge=${challenge}&code_challenge_method=S256`,
    )).text();
    const requestId = extractRequestId(consentHtml);
    const approve = await fetch(`${base}/oauth/authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ request_id: requestId, decision: 'approve', passcode: httpServer.credentials.ownerPasscode! }),
      redirect: 'manual',
    });
    const code = new URL(approve.headers.get('location')!).searchParams.get('code')!;
    const { access_token } = await (await fetch(`${base}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: httpServer.credentials.clientId,
        client_secret: httpServer.credentials.clientSecret!,
        code_verifier: verifier,
      }),
    })).json() as { access_token: string };

    const list = await (await fetch(`${base}/yard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    })).json() as { result: { tools: Array<{ name: string }> } };
    assert.deepEqual(list.result.tools.map(t => t.name), ['yard_list_projects', 'mneme_search']);

    const callYard = await (await fetch(`${base}/yard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'yard_list_projects', arguments: {} } }),
    })).json() as { result: { content: Array<{ text: string }> } };
    assert.equal(JSON.parse(callYard.result.content[0]!.text).tool, 'yard_list_projects');

    const callMneme = await (await fetch(`${base}/yard`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${access_token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'mneme_search', arguments: { q: 'hello' } } }),
    })).json() as { result: { content: Array<{ text: string }> } };
    assert.equal(callMneme.result.content[0]?.text, 'merged:hello');
  } finally {
    await httpServer.close();
    await fakeSocket.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('yard-mcp-http exposes an OAuth-free loopback MCP endpoint with caller forwarding', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-mcp-http-local-'));
  const socketPath = join(dir, 'yard-mcp.sock');
  const statePath = join(dir, 'yard-mcp-oauth.json');
  const fakeSocket = await startFakeYardSocket(socketPath);
  const localPort = await freeTcpPort();
  const httpServer = await createYardMcpHttpServer({
    host: '127.0.0.1',
    port: 0,
    localPort,
    socketPath,
    statePath,
  });
  try {
    const localBase = `http://127.0.0.1:${httpServer.localPort}`;
    const init = await fetch(`${localBase}/yard/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Yard-Caller-Engine': 'acp', 'X-Yard-Caller-Thread-Id': 'sess-1' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } }),
    });
    assert.equal(init.status, 200);
    const list = await fetch(`${localBase}/yard/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Yard-Caller-Thread-Id': 'sess-1' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }),
    });
    assert.equal(list.status, 200);
    assert.deepEqual(fakeSocket.calls.at(-1)?.params.caller, { engine: 'external', threadId: 'sess-1' });
    const call = await fetch(`${localBase}/yard/mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Yard-Caller-Engine': 'acp',
        'X-Yard-Caller-Thread-Id': 'sess-1',
        'X-Yard-Caller-Host-Id': 'local',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'yard_list_projects', arguments: {} } }),
    });
    assert.equal(call.status, 200);
    const lastCall = fakeSocket.calls.at(-1);
    assert.equal(lastCall?.method, 'tools/call');
    assert.deepEqual(lastCall?.params.caller, { engine: 'acp', threadId: 'sess-1', hostId: 'local' });

    const blocked = await fetch(`${localBase}/yard/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '127.0.0.1' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 4, method: 'ping' }),
    });
    assert.equal(blocked.status, 403);
    const options = await fetch(`${localBase}/yard/mcp`, { method: 'OPTIONS' });
    assert.equal(options.status, 204);
    assert.equal(options.headers.get('allow'), 'POST, GET, DELETE, OPTIONS');
    const publicUnauth = await fetch(`http://127.0.0.1:${httpServer.port}/mcp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 5, method: 'ping' }),
    });
    assert.equal(publicUnauth.status, 401);
    await assert.rejects(() => createYardMcpHttpServer({
      port: 18788,
      localPort: 18788,
      socketPath,
      statePath: join(dir, 'other-state.json'),
    }), /localPort must differ/);
  } finally {
    await httpServer.close();
    await fakeSocket.close();
    await rm(dir, { recursive: true, force: true });
  }
});
