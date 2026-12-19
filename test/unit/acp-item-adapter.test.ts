import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acpDisplayRows,
  acpEventsToItems,
  displayItemEntries,
  parseAcpSessionUpdate,
  type AcpTranscriptEvent,
} from '@agent-yard/agent-core';

test('acpEventsToItems + displayItemEntries folds earlier reply and tools into Work while keeping final reply top-level', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Check package.json', timestampMs: 1 },
    { kind: 'agent_thought_chunk', text: 'Let me inspect ', timestampMs: 2 },
    { kind: 'agent_thought_chunk', text: 'the file.', timestampMs: 3 },
    { kind: 'agent_message_chunk', text: 'I will read package.json now.', timestampMs: 4 },
    { kind: 'tool_call', toolCallId: 't1', title: 'Read package.json', toolKind: 'read', status: 'in_progress', timestampMs: 5 },
    { kind: 'tool_call_update', toolCallId: 't1', status: 'completed', rawOutput: '{"name":"agent-yard"}', timestampMs: 6 },
    { kind: 'agent_message_chunk', text: 'The package name is ', timestampMs: 7 },
    { kind: 'agent_message_chunk', text: '`agent-yard`.', timestampMs: 8 },
    { kind: 'turn_complete', stopReason: 'end_turn', timestampMs: 9 },
  ];

  const items = acpEventsToItems(events);
  const entries = displayItemEntries(items);

  assert.equal(entries.length, 5);
  assert.deepEqual(
    entries.map(e => [e.item.type, e.role, e.layout]),
    [
      ['userMessage', 'bubble', 'start-slice'],
      ['reasoning', 'work', 'fold'],
      ['agentMessage', 'final', 'fold'],
      ['mcpToolCall', 'work', 'fold'],
      ['agentMessage', 'final', 'readable-reply'],
    ],
  );

  const rows = acpDisplayRows(events);
  assert.deepEqual(
    rows.map(r => r.kind === 'work-section' ? `work(${r.workEntries?.length})` : r.entry?.item.type),
    ['userMessage', 'work(3)', 'agentMessage'],
  );
  assert.equal(rows[2]?.entry?.displayText, 'The package name is `agent-yard`.');
});

test('permission_request, plan, and error stay keep at top-level without reordering', () => {
  const events: AcpTranscriptEvent[] = [
    { kind: 'user_message', id: 'u1', text: 'Run tests', timestampMs: 1 },
    { kind: 'plan', entries: [{ content: 'Run unit tests', status: 'in_progress' }], timestampMs: 2 },
    { kind: 'tool_call', toolCallId: 't1', title: 'npm test', toolKind: 'execute', status: 'pending', timestampMs: 3 },
    {
      kind: 'permission_request',
      requestId: 'req-1',
      toolCallId: 't1',
      title: 'Run npm test',
      options: [
        { optionId: 'allow', name: 'Allow once', kind: 'allow_once' },
        { optionId: 'deny', name: 'Reject', kind: 'reject_once' },
      ],
      timestampMs: 4,
    },
    { kind: 'error', id: 'e1', message: 'User rejected command', timestampMs: 5 },
  ];

  const rows = acpDisplayRows(events, { streaming: true });
  assert.deepEqual(
    rows.map(r => r.kind === 'work-section' ? `work(${r.workEntries?.length})` : r.entry?.item.type),
    ['userMessage', 'todo-list', 'work(1)', 'permissionRequest', 'error'],
  );
});

test('parseAcpSessionUpdate normalizes message, thought, tool_call, and plan payloads', () => {
  assert.deepEqual(
    parseAcpSessionUpdate({ sessionUpdate: 'agent_message_chunk', content: { type: 'text', text: 'hi' } }, 10),
    { kind: 'agent_message_chunk', text: 'hi', timestampMs: 10 },
  );
  assert.deepEqual(
    parseAcpSessionUpdate({ sessionUpdate: 'agent_thought_chunk', content: { type: 'text', text: 'hmm' } }, 11),
    { kind: 'agent_thought_chunk', text: 'hmm', timestampMs: 11 },
  );
  const tool = parseAcpSessionUpdate({ sessionUpdate: 'tool_call', toolCallId: 'tc1', title: 'List files', kind: 'read', status: 'in_progress' }, 12);
  assert.equal(tool?.kind, 'tool_call');
  assert.equal(tool?.kind === 'tool_call' ? tool.title : '', 'List files');
});
