import assert from 'node:assert/strict';
import { test } from 'node:test';
import { installSideChat } from '../src/native/side-chat.ts';
import type { SideChatRenderer, SideChatRuntime } from '../src/native/side-chat.ts';

test('restored side tabs hydrate native state before opening, preserve aliases, and never replace the main route', async t => {
  const storage = new Map<string, string>();
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  } });
  t.after(() => { if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage); else Reflect.deleteProperty(globalThis, 'localStorage'); });
  const calls: any[] = [], tabs = new Map<string, any>();
  const scope = { value: { conversationId: 'main', pathname: '/local/main' }, get: (_atom: unknown, key?: string) => tabs.get(key!) };
  const controller = { tabById$: {}, activateTab: (_scope: unknown, id: string) => calls.push(['activate', id]),
    openTab: async (_scope: unknown, _type: unknown, options: any) => { calls.push(['open', options]); tabs.set(options.id, options); return options; } };
  const manager = { resumeConversation: async (params: any) => { calls.push(['resume', params]); return { status: 'ready' }; } };
  const app = { dL() {}, lL() {}, mL: { kind: 'local-side-chat', Component: () => null,
    durableRoute: { version: 1, serialize: (_scope: unknown, _props: unknown, saved: unknown) => saved,
      restore: async () => { calls.push(['original-restore']); return true; } } },
    cL: () => null, uwn: controller, rwn: controller, WPr: () => manager, Ngr: () => ({}),
    Mwr: (_scope: unknown, binding: any) => calls.push(['bind', binding]) } as unknown as SideChatRenderer;
  installSideChat({ gzt: () => ({}) } as SideChatRuntime, app);
  assert.equal(app.mL.durableRoute.serialize(scope as any, {} as any, undefined), undefined);
  const chat = { workbenchSideChat: true, hostId: 'local', conversationId: 'history', clientThreadId: 'client-new-thread:side-alias' };
  const context = { scope, target: 'right', descriptor: { kind: 'local-side-chat', params: chat, payloadVersion: 1, tabId: 'sidechat:history' } };
  assert.equal(await app.mL.durableRoute.restore(context as any), true);
  assert.deepEqual(calls.map(call => call[0]), ['resume', 'bind', 'open']);
  assert.equal(calls[0][1].preserveServerConfiguration, true);
  const options = calls[2][1];
  assert.equal(options.props.clientThreadId, chat.clientThreadId);
  assert.equal(options.props.conversationId, 'history');
  assert.equal(options.durableRoute.params.clientThreadId, chat.clientThreadId);
  assert.equal(options.onClose, undefined); // Closing a tab must not discard or interrupt its conversation.
  assert.equal(scope.value.pathname, '/local/main');
  assert.equal(await app.mL.durableRoute.restore(context as any), true);
  assert.equal(calls.at(-1)[0], 'activate');
  assert.equal(calls.filter(call => call[0] === 'resume').length, 1);
  assert.equal(await app.mL.durableRoute.restore({ ...context, descriptor: { ...context.descriptor, payloadVersion: 2 } } as any), false);
  await assert.rejects(app.mL.durableRoute.restore({ ...context, descriptor: { ...context.descriptor,
    tabId: 'sidechat:main', params: { ...chat, conversationId: 'main' } } } as any), /另一段对话/);
  assert.equal(await app.mL.durableRoute.restore({ ...context, descriptor: { ...context.descriptor, params: { accountId: 'cloud-account' } } } as any), true);
  assert.equal(calls.at(-1)[0], 'original-restore');
});
