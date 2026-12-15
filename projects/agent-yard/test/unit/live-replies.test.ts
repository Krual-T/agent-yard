import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LiveReplies } from '../../packages/host-server/src/transport/live-replies.ts';
import { TurnStream } from '@agent-yard/agent-core';

test('partial reply survives handoff, parallel subscriber replay and repeated tokens', () => {
  const live = new LiveReplies();
  const a = Symbol(), b = Symbol(), c = Symbol();
  const p = {threadId:'t',turnId:'turn',itemId:'item'};
  const start = (s: symbol) => live.observe(s, 'ssh', 'item/started', {...p,item:{id:p.itemId,type:'agentMessage'}});
  const delta = (s: symbol, delta: string) => live.observe(s,'ssh','item/agentMessage/delta',{...p,delta});
  const read = () => {
    const page: {data: {item:{text:string}}[]} = {data:[]};
    live.append('ssh',{...p,sortDirection:'asc'},page);
    return page.data[0]?.item.text;
  };
  start(a);
  delta(a,'前半句');
  start(b);
  delta(b,'前');
  delta(b,'半句');
  assert.equal(read(),'前半句');
  live.detach(a);
  delta(b,'后半句');
  live.resume(c,'ssh','t');
  delta(c,'后半句');
  delta(b,'后半句');
  live.detach(b);
  assert.equal(read(),'前半句后半句后半句');
  live.observe(c,'ssh','turn/completed',{threadId:p.threadId,turn:{id:p.turnId}});
  assert.equal(read(),undefined);
});

test('disconnect invalidates old activity without deleting a replacement read', async () => {
  const stream = new TurnStream('t');
  function deferred() {
    let resolve!: (items: []) => void;
    const promise = new Promise<[]>(done => { resolve = done; });
    return { promise, resolve };
  }
  const first = deferred();
  const next = deferred();
  const old = stream.readActivity('turn', () => first.promise);
  stream.receive({data:{type:'codex-app-server-connection-changed',hostId:'local',state:'disconnected'}});
  const fresh = stream.readActivity('turn', () => next.promise);
  first.resolve([]);
  await assert.rejects(old,/conversation changed/);
  const joined = stream.readActivity('turn', async () => { throw Error('unexpected duplicate'); });
  next.resolve([]);
  assert.deepEqual(await Promise.all([fresh, joined]),[[],[]]);
});
