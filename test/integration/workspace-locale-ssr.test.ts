import assert from 'node:assert/strict';
import { on, once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { get } from 'node:http';
import { join } from 'node:path';
import { test } from 'node:test';
import { text } from 'node:stream/consumers';
import WebSocket from 'ws';
import { createYardServer } from '../../packages/host-server/src/server.ts';
import { createFakeCodex } from '../helpers/fake-codex.ts';
import { yardFixture } from '../helpers/yard-fixture.ts';

async function documentLocale(url: string, language?: string) {
  // Unlike fetch, node:http does not add Accept-Language: * to a headerless request.
  const headers = language === undefined ? {} : { 'Accept-Language': language };
  const request = get(url, { headers, agent: false, signal: AbortSignal.timeout(5000) });
  const [response] = await once(request, 'response');
  const html = await text(response);
  assert.equal(response.statusCode, 200, url);
  return /<html lang="([^"]+)"/.exec(html)?.[1];
}

test('document language follows each request until a WS preference overrides it, then resets', async t => {
  const root = await mkdtemp('/tmp/yard-locale-');
  let fake: Awaited<ReturnType<typeof createFakeCodex>> | undefined;
  let app: Awaited<ReturnType<typeof createYardServer>> | undefined;
  let client: WebSocket | undefined;
  t.after(async () => {
    client?.terminate();
    try { await app?.close(); }
    finally {
      try { await fake?.close(); }
      finally { await rm(root, { recursive: true, force: true }); }
    }
  });

  fake = await createFakeCodex(root);
  app = await createYardServer({
    ...await yardFixture(root), socketPath: fake.socketPath, port: 0, workspace: root,
    codexHome: join(root, 'codex'), dataDir: join(root, 'data'), sshConfigPath: join(root, 'ssh-config'),
  });
  const page = app.url + '/settings/general-settings';
  const socket = new WebSocket(app.url.replace('http', 'ws') + '/native-host', { origin: app.url, handshakeTimeout: 5000 });
  client = socket;
  await once(socket, 'open');
  let sequence = 0;
  async function host(endpoint: string, body: unknown = {}) {
    const requestId = 'locale-' + ++sequence;
    const replies = on(socket, 'message', { signal: AbortSignal.timeout(5000) });
    socket.send(JSON.stringify({ type: 'fetch', requestId, url: 'vscode://codex/' + endpoint, body: JSON.stringify(body) }));
    for await (const [bytes] of replies) {
      const message = JSON.parse(String(bytes));
      if (message.type !== 'fetch-response' || message.requestId !== requestId) continue;
      assert.equal(message.responseType, 'success', endpoint);
      return message.body;
    }
    throw new Error(`Missing response for ${endpoint}`);
  }
  const setLocale = (value: string) => host('set-setting', { key: 'localeOverride', value });

  assert.equal(await documentLocale(page), 'zh-CN');
  assert.equal(await documentLocale(page, 'en-US,en;q=0.9,zh-CN;q=0.8'), 'en-US');
  assert.equal((await host('startup-sidebar')).locale, 'zh-CN');
  assert.equal(await documentLocale(page, 'fr;q=0.6,zh-TW;q=0.9'), 'zh-CN');
  assert.equal(await documentLocale(app.url + '/', 'en-GB'), 'en-US');

  await setLocale('en-US');
  assert.equal(await documentLocale(page, 'zh-CN'), 'en-US');
  assert.equal((await host('startup-sidebar')).locale, 'en-US');

  await setLocale('');
  assert.equal(await documentLocale(page, 'zh-CN,zh;q=0.9'), 'zh-CN');
  assert.equal(await documentLocale(page, 'en-US,en;q=0.9'), 'en-US');
  assert.equal((await host('startup-sidebar')).locale, 'zh-CN');

  await setLocale('zh-CN');
  assert.equal(await documentLocale(page, 'en-US'), 'zh-CN');
});
