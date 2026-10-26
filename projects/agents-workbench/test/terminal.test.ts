import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { TerminalHost } from '../src/native/terminal.ts';
import type { TerminalEvent } from '../src/native/terminal-protocol.ts';
import { BrowserTerminal, terminalRpcService } from '../src/native/browser-terminal.ts';

async function fixture(t: import('node:test').TestContext) {
  const cwd = await mkdtemp('/tmp/aw-term-');
  const events: TerminalEvent[] = [];
  const host = new TerminalHost({ workspace: cwd, hosts: new Map(), send: event => events.push(event) });
  t.after(async () => { await host.dispose(); await rm(cwd, { recursive: true, force: true }); });
  async function until(predicate: () => boolean) {
    const deadline = Date.now() + 6000;
    while (!predicate()) { if (Date.now() >= deadline) throw new Error('Terminal timed out: ' + JSON.stringify(events)); await delay(20); }
  }
  const output = (id: string) => events.filter(event => event.sessionId === id && event.type === 'data').map(event => event.type === 'data' ? event.data : '').join('');
  return { host, cwd, events, until, output };
}

async function alive(pid: number) {
  try { const status = await readFile(`/proc/${pid}/stat`, 'utf8'); return status.slice(status.lastIndexOf(')') + 2)[0] !== 'Z'; }
  catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false; throw error; }
}

test('a real PTY preserves cwd, streams lines, resizes, interrupts and reattaches to the same shell', async t => {
  const h = await fixture(t);
  const request = { sessionId: 'shell', cwd: h.cwd, hostId: 'local', conversationId: 'test' };
  await h.host.request('create', [request]);
  await h.host.request('write', ['shell', `printf '__PID__=%s\\n' "$$"; pwd; stty size\r`]);
  await h.until(() => /__PID__=\d+/.test(h.output('shell')) && h.output('shell').includes(h.cwd + '\r\n'));
  const pid = Number(/__PID__=(\d+)/.exec(h.output('shell'))![1]);
  assert.ok(h.output('shell').includes(h.cwd + '\r\n'));
  await h.host.request('create', [request]);
  await h.host.request('attach', [request]);
  await h.host.request('write', ['shell', `printf '__SAME__=%s\\n' "$$"\r`]);
  await h.until(() => h.output('shell').includes(`__SAME__=${pid}`));
  await h.host.request('resize', ['shell', 93, 31, true]);
  await h.host.request('write', ['shell', 'stty size\r']);
  await h.until(() => h.output('shell').includes('31 93\r\n'));
  await h.host.request('write', ['shell', `for i in 1 2 3; do printf '__TICK__%s\\n' "$i"; sleep .1; done\r`]);
  await h.until(() => h.output('shell').includes('__TICK__1\r\n'));
  await h.until(() => h.output('shell').includes('__TICK__3\r\n'));
  await h.host.request('write', ['shell', `sleep 60 & printf '__CHILD__=%s\\n' "$!"; wait\r`]);
  await h.until(() => /__CHILD__=\d+/.test(h.output('shell')));
  const child = Number(/__CHILD__=(\d+)/.exec(h.output('shell'))![1]);
  await h.host.request('write', ['shell', '\x03']);
  await h.host.request('write', ['shell', `printf '__INTERRUPTED__\\n'\r`]);
  await h.until(() => h.output('shell').includes('__INTERRUPTED__\r\n'));
  await h.host.request('close', ['shell']);
  assert.equal(await alive(pid), false);
  for (let n = 0; n < 100 && await alive(child); n++) await delay(20);
  assert.equal(await alive(child), false);
  assert.ok(h.events.some(event => event.type === 'exit' && event.sessionId === 'shell'));
  await assert.rejects(h.host.request('write', ['shell', 'echo after-close\r']), /已关闭/);
  await h.host.request('create', [{ ...request, sessionId: 'new-shell' }]);
  await h.host.request('write', ['new-shell', `printf '__NEW__=%s\\n' "$$"\r`]);
  await h.until(() => /__NEW__=\d+/.test(h.output('new-shell')));
  assert.notEqual(Number(/__NEW__=(\d+)/.exec(h.output('new-shell'))![1]), pid);
});

test('terminal targets and page ownership remain isolated and cancelled creation leaves no process', async t => {
  const a = await fixture(t), b = await fixture(t);
  await Promise.all([a.host.request('create', [{ sessionId: 'same', cwd: a.cwd }]), b.host.request('create', [{ sessionId: 'same', cwd: b.cwd }])]);
  await a.host.dispose();
  await b.host.request('write', ['same', `printf '__OTHER_PAGE__\\n'; pwd\r`]);
  await b.until(() => b.output('same').includes('__OTHER_PAGE__\r\n') && b.output('same').includes(b.cwd));
  assert.ok(b.output('same').includes(b.cwd));
  await assert.rejects(b.host.request('create', [{ sessionId: 'remote', hostId: 'remote-ssh-unknown', cwd: b.cwd }]), /未登记/);
  await assert.rejects(b.host.request('create', [{ sessionId: 'same', cwd: '/different' }]), /目标已变化/);
  await assert.rejects(b.host.request('attach', [{ sessionId: 'same', cwd: a.cwd }]), /目标已变化/);
  assert.equal(await b.host.request('attachExisting', [{ sessionId: 'same', cwd: a.cwd }]), false);
  await assert.rejects(b.host.request('create', [{ sessionId: 'missing', cwd: b.cwd + '/missing' }]), /ENOENT/);
  const opening = b.host.request('create', [{ sessionId: 'cancelled', cwd: b.cwd }]);
  await b.host.request('close', ['cancelled']);
  await opening;
  assert.equal(b.events.some(event => event.type === 'attached' && event.sessionId === 'cancelled'), false);
});

test('RPC subscriptions retain their callback and a disconnect closes the shell without replaying input', async () => {
  const requests: unknown[] = [], events: TerminalEvent[] = [];
  let disposed = 0, duplicated = 0;
  const listener = Object.assign(async (event: TerminalEvent) => { events.push(event); }, {
    dup() { duplicated++; return listener; }, onRpcBroken() {}, [Symbol.dispose]() { disposed++; },
  });
  const transport = new BrowserTerminal(async (operation, args) => { requests.push([operation, args]); });
  const service = terminalRpcService(class {}, transport);
  service.subscribe(listener);
  await service.create({ sessionId: 'browser', hostId: 'local', cwd: '/tmp' });
  transport.receive({ type: 'attached', sessionId: 'browser', shell: 'bash', cwd: '/tmp' });
  await service.write('browser', 'sleep 60\r');
  transport.disconnected();
  transport.disconnected();
  assert.equal(requests.length, 2);
  assert.equal(events.filter(event => event.type === 'exit').length, 1);
  assert.match((events.at(-1) as Extract<TerminalEvent, {type: 'exit'}>).error!, /不会重发/);
  service.unsubscribe();
  assert.equal(duplicated, 1);
  assert.equal(disposed, 1);
});
