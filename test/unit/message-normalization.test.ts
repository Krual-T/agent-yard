import assert from 'node:assert/strict';
import { test } from 'node:test';
import { messageDisplayText, normalizeMessageText } from '../../packages/web-ui/src/features/messages/message-normalization.ts';

test('normalizes App control envelopes before markdown', () => {
  assert.deepEqual(normalizeMessageText('<![CDATA[ hello\n\nworld ]]>', { final: true }), {
    content: 'hello\n\nworld', removed: true, incomplete: false,
  });
  assert.equal(normalizeMessageText('[external_agent_tool_call: worker]\nsecret\n[/external_agent_tool_call]\nVisible').content, 'Visible');
  const fencedEnvelope = '```text\n[external_agent_tool_call: worker]\nsecret\n[/external_agent_tool_call]\n```';
  assert.equal(normalizeMessageText(fencedEnvelope).content, fencedEnvelope);
  assert.equal(normalizeMessageText('Before\n<oai-mem-citation>hidden</oai-mem-citation>\nAfter').content, 'Before\n\nAfter');
  assert.deepEqual(normalizeMessageText('Before\n<oai-mem-citation>', { streaming: true }), {
    content: 'Before', removed: true, incomplete: true,
  });
});

test('protects fenced and inline code from memory-citation scrubbing', () => {
  const fenced = '```text\n<oai-mem-citation>example</oai-mem-citation>\n```';
  assert.equal(normalizeMessageText(fenced).content, fenced);
  const inline = 'Keep `<oai-mem-citation>shown</oai-mem-citation>` in docs';
  assert.equal(normalizeMessageText(inline).content, inline);
  const outside = '```text\n<oai-mem-citation>example</oai-mem-citation>\n```\n<oai-mem-citation>hidden</oai-mem-citation>\nVisible';
  assert.equal(normalizeMessageText(outside).content, fenced + '\n\nVisible');
});

test('hides imported and external-only messages', () => {
  assert.deepEqual(normalizeMessageText('<EXTERNAL SESSION IMPORTED>'), { content: '', removed: true, incomplete: false });
  assert.deepEqual(normalizeMessageText('[external tool result]'), { content: '', removed: true, incomplete: false });
});

test('removes the App proposed-plan transport envelope', () => {
  assert.equal(normalizeMessageText('<proposed_plan>\nPlan\n</proposed_plan>').content, 'Plan');
  assert.equal(normalizeMessageText('<proposed_plan>\nPlan\n</proposed_plan>\n', { streaming: true }).content, 'Plan');
  assert.equal(normalizeMessageText('Plan\n</proposed_', { streaming: true }).content, 'Plan');
});

test('recognizes skipped completions and wrapped skip_notification payloads', async () => {
  const { normalizeAssistantMessage, parseAutomationUserMessage } = await import('@agent-yard/agent-core');
  const skipped = normalizeAssistantMessage(':: SKIP_COMPLETION ::', { phase: 'final_answer', isStreaming: false });
  assert.equal(skipped.isSkippedCompletion, true);
  assert.equal(skipped.content, '');
  const wrapped = normalizeAssistantMessage('```json\n{"type":"skip_notification"}\n```', {
    phase: 'final_answer', isStreaming: false, automationKind: 'cron',
  });
  assert.equal(wrapped.isSkippedCompletion, true);
  const withReason = normalizeAssistantMessage('{"type":"skip_notification","reason":"Done"}', {
    phase: 'final_answer', isStreaming: false, automationKind: 'cron',
  });
  assert.equal(withReason.isSkippedCompletion, false);
  assert.equal(withReason.content, 'Done');
  assert.deepEqual(parseAutomationUserMessage(
    '<codex_automation_message><automation_id>a1</automation_id><title>T &amp; T</title><body>Run it</body></codex_automation_message>'),
  { automationId: 'a1', title: 'T & T', message: 'Run it' });
});

test('handles browser-complete directives and heartbeat structured output', async () => {
  const { normalizeAssistantMessage } = await import('@agent-yard/agent-core');
  const commentary = normalizeAssistantMessage('::browser-complete{title="Checked"}', {
    phase: 'commentary', isStreaming: false, hasBrowserActivity: true,
  });
  assert.equal(commentary.content, '');
  assert.equal(commentary.hidden, true);
  const final = normalizeAssistantMessage('::browser-complete{title="Checked"}\n\nFinal text', {
    phase: 'final_answer', isStreaming: false, hasBrowserActivity: true,
  });
  assert.equal(final.content, 'Final text');
  const heartbeat = normalizeAssistantMessage(
    '<heartbeat><decision>NOTIFY</decision><message>Report ready</message></heartbeat>', {
      phase: 'final_answer', isStreaming: false, automationKind: 'heartbeat',
    });
  assert.equal(heartbeat.content, '');
  assert.deepEqual(heartbeat.structuredOutput, { type: 'heartbeat', decision: 'NOTIFY', notificationMessage: 'Report ready' });
  const quiet = normalizeAssistantMessage('DONT_NOTIFY', {
    phase: 'final_answer', isStreaming: false, automationKind: 'heartbeat',
  });
  assert.equal(quiet.structuredOutput?.decision, 'DONT_NOTIFY');
});

test('renders user prompts verbatim without assistant scrubbing', () => {
  const prompt = '<proposed_plan>\nKeep <oai-mem-citation>x</oai-mem-citation>\n</proposed_plan>';
  assert.deepEqual(messageDisplayText(prompt, { user: true }), {
    content: prompt, removed: false, incomplete: false,
  });
  assert.equal(messageDisplayText(prompt, { user: false }).removed, true);
});
