import test from 'node:test';
import assert from 'node:assert/strict';
import { agentDisplayName, agentNames, agentActionIds, agentActionPresentation } from '../public/agent-activity.mjs';

test('agent paths use the native leaf-name format and leave unnamed parents unnamed', () => {
  for (const [path, name] of [['/root', null], ['/root/code_REVIEW', 'Code review'], ['/root/one// API-audit /', 'Api audit'], ['/root/中文_界面', '中文 界面']]) {
    assert.equal(agentDisplayName(path), name);
  }
});

test('receiver counts include distinct ids from requests, hydrated threads and state results', () => {
  const item = { tool: 'wait', status: 'completed', receiverThreadIds: ['a', 'b', 'a'], receiverThreads: [{ threadId: 'c' }], agentsStates: { b: { status: 'completed' }, c: { status: 'running' } } };
  assert.deepEqual(agentActionIds(item), ['a', 'b', 'c']);
  assert.equal(agentActionPresentation(item, 'completed').label, '已等待 3 个 Agent');
});

test('existing native events and hydrated receivers provide names without substituting ids for display names', () => {
  const names = agentNames([
    { type: 'subAgentActivity', agentThreadId: 'a', agentPath: '/root/check_ui' },
    { type: 'collabAgentToolCall', receiverThreads: [{ threadId: 'b', thread: { agentNickname: 'Ada', agentRole: 'explorer' } },
      { threadId: 'c', thread: { source: { subAgent: { thread_spawn: { agent_nickname: 'Lin', agent_role: 'default' } } } } }] },
    { type: 'subAgentActivity', agentThreadId: 'b', agentPath: '/root/path_fallback', kind: 'completed' },
  ]);
  assert.deepEqual([...names], [['a', { name: 'Check ui' }], ['b', { name: 'Ada', role: 'explorer' }], ['c', { name: 'Lin', role: null }]]);
  const model = agentActionPresentation({ tool: 'spawnAgent', status: 'completed', receiverThreadIds: ['unknown'], prompt: '  Keep exact\n指令  ' }, 'completed', names);
  assert.deepEqual(model.rows, [{ key: 'generic', text: '已创建 Agent', prompt: '' }, { key: 'input', text: '输入：  Keep exact\n指令  ', prompt: '' }]);
});

test('instructions and agent state messages retain their full text while action state remains independent', () => {
  const names = new Map([['a', { name: 'Ada', role: 'explorer' }]]);
  const item = { tool: 'spawnAgent', status: 'completed', receiverThreadIds: ['a'], prompt: '  inspect\n<script>text</script>  ', agentsStates: { a: { status: 'running' } } };
  assert.deepEqual(agentActionPresentation(item, 'inProgress', names).rows, [
    { key: 'a', text: '已创建 Ada (explorer)，指令：', prompt: item.prompt },
  ]);
  const wait = { ...item, tool: 'wait', prompt: null, agentsStates: { a: { status: 'errored', message: '完整错误\n下一行' } } };
  assert.equal(agentActionPresentation(wait, 'completed', names).rows[0].text, '已等待 Ada (explorer)（出错：完整错误\n下一行）');
  for (const tool of ['closeAgent', 'resumeAgent']) assert.equal(agentActionPresentation({ ...wait, tool }, 'completed', names).rows[0].text.includes('完整错误'), false);
});

test('native action status controls labels, and interruption and waiting never synthesize success', () => {
  const item = { tool: 'wait', status: 'inProgress', receiverThreadIds: ['a'], _complete: true };
  assert.equal(agentActionPresentation(item, 'inProgress').running, true);
  assert.equal(agentActionPresentation(item, 'interrupted').label, '已中断 1 个 Agent');
  assert.equal(agentActionPresentation(item, 'interrupted').running, false);
  assert.equal(agentActionPresentation({ ...item, status: 'failed' }, 'completed').label, '等待失败 1 个 Agent');
  assert.equal(agentActionPresentation({ ...item, status: 'completed' }, 'inProgress').running, false);
});
