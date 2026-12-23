import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createUsage } from '../../packages/host-server/src/features/usage/usage.ts';

const sessionId = '11111111-1111-1111-1111-111111111111';

function pngDataUrl(width: number, height: number): string {
  const bytes = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write('IHDR', 12, 'ascii');
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return 'data:image/png;base64,' + bytes.toString('base64');
}

function fixtureLines(id: string, withTools: boolean): string[] {
  const lines: unknown[] = [
    { timestamp: '2026-12-17T10:00:00.000Z', type: 'session_meta', payload: { id, timestamp: '2026-12-17T10:00:00.000Z', cwd: '/tmp/project' } },
    { timestamp: '2026-12-17T10:00:00.100Z', type: 'response_item', payload: { type: 'message', role: 'developer', content: [{ type: 'input_text', text: '<skills_instructions>Do not use as title</skills_instructions>' }] } },
    { timestamp: '2026-12-17T10:00:00.200Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '# AGENTS.md instructions for /tmp/project\n\n<INSTRUCTIONS>ignore me</INSTRUCTIONS>' }] } },
    { timestamp: '2026-12-17T10:00:00.500Z', type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '  Please inspect the project status. <system-reminder>ignore this label</system-reminder>  ' }] } },
  ];
  if (withTools) {
    lines.push(
      { timestamp: '2026-12-17T10:00:01.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'call_1', name: 'exec_command',
        arguments: JSON.stringify({ cmd: "sed -n '1,50p' foo.txt", workdir: '/tmp/project' }) } },
      { timestamp: '2026-12-17T10:00:01.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_1',
        output: 'Chunk ID: a\nWall time: 0.1 seconds\nProcess exited with code 0\nOriginal token count: 100\nOutput:\nhello world\nline2' } },
      { timestamp: '2026-12-17T10:00:01.200Z', type: 'token_usage_record', payload: { response_id: 'r1', model: 'test',
        usage: { input_tokens: 1000, cached_input_tokens: 500, output_tokens: 50, reasoning_output_tokens: 0 } } },
      { timestamp: '2026-12-17T10:00:02.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'call_2', name: 'exec_command',
        arguments: JSON.stringify({ cmd: 'rg -n "foo bar" .', workdir: '/tmp/project' }) } },
      { timestamp: '2026-12-17T10:00:02.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_2',
        output: 'Chunk ID: b\nOriginal token count: 500\nOutput:\nWarning: truncated output (original token count: 500)\nTotal output lines: 200\nfirst line here' } },
      { timestamp: '2026-12-17T10:00:02.200Z', type: 'token_usage_record', payload: { response_id: 'r2', model: 'test',
        usage: { input_tokens: 1400, cached_input_tokens: 700, output_tokens: 60, reasoning_output_tokens: 0 } } },
      { timestamp: '2026-12-17T10:00:02.300Z', type: 'event_msg', payload: { type: 'token_count', info: { model_context_window: 237500 } } },
      { timestamp: '2026-12-17T10:00:03.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'call_img', name: 'view_image',
        arguments: JSON.stringify({ path: '/tmp/a.png' }) } },
      { timestamp: '2026-12-17T10:00:03.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'call_img',
        output: [{ type: 'input_image', detail: 'high', image_url: pngDataUrl(768, 768) }] } },
      { timestamp: '2026-12-17T10:00:03.200Z', type: 'token_usage_record', payload: { response_id: 'r3', model: 'test',
        usage: { input_tokens: 1500, cached_input_tokens: 900, output_tokens: 40, reasoning_output_tokens: 10 } } },
      { timestamp: '2026-12-17T10:00:04.000Z', type: 'compacted', payload: { message: 'summary' } },
      { timestamp: '2026-12-17T10:00:05.000Z', type: 'response_item', payload: { type: 'custom_tool_call', call_id: 'call_exec', name: 'exec',
        input: 'const r = await tools.exec_command({cmd:"git status --short",workdir:"/tmp/project"}); text(r.output);' } },
      { timestamp: '2026-12-17T10:00:05.100Z', type: 'response_item', payload: { type: 'custom_tool_call_output', call_id: 'call_exec',
        output: [{ type: 'input_text', text: 'Script completed\nWall time 0.1 seconds\nOutput:\nOn branch main' }] } },
      { timestamp: '2026-12-17T10:00:05.200Z', type: 'token_usage_record', payload: { response_id: 'r4', turn_context: { model: 'reasoning' },
        usage: { input_tokens: 2000, cached_input_tokens: 800, output_tokens: 30, reasoning_output_tokens: 5 } } },
      { timestamp: '2026-12-17T10:00:05.300Z', type: 'event_msg', payload: { type: 'token_count', info: { model_context_window: 237500 } } },
    );
  }
  return lines.map(line => JSON.stringify(line));
}

function setup(t: { after(fn: () => void): void }) {
  const home = mkdtempSync(join(tmpdir(), 'yard-usage-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const active = join(home, 'sessions', '2026', '12', '17');
  const archived = join(home, 'archived_sessions', '2026', '12', '16');
  mkdirSync(active, { recursive: true });
  mkdirSync(archived, { recursive: true });
  writeFileSync(join(active, `rollout-2026-12-17T10-00-00-${sessionId}.jsonl`), fixtureLines(sessionId, true).join('\n') + '\n');
  writeFileSync(join(archived, 'rollout-2026-12-16T10-00-00-22222222-2222-2222-2222-222222222222.jsonl'),
    fixtureLines('22222222-2222-2222-2222-222222222222', false).join('\n') + '\n');
  return createUsage({ codexHome: home });
}

test('usage parser attributes logged, context-delta, image, and estimated tokens', async t => {
  const usage = setup(t);
  const report = await usage.fetch('usage-report', { limit: 10, top: 10 }) as Record<string, any>;
  assert.equal(report.summary.sessions, 1);
  assert.equal(report.summary.matchedSessions, 1);
  assert.equal(report.summary.calls, 4);
  assert.equal(report.summary.origTokens, 1369);
  assert.equal(report.summary.actualTokens, 1219);
  assert.equal(report.summary.savedTokens, 150);
  assert.equal(report.summary.truncated, 1);
  assert.equal(report.summary.compactions, 1);
  assert.deepEqual(report.summary.tokenSources, { logged: 1, context_delta: 1, estimated: 1, image: 1 });
  assert.equal(report.summary.totalInputTokens, 5900);
  assert.equal(report.summary.totalCachedInputTokens, 2900);
  assert.equal(report.summary.totalOutputTokens, 180);
  assert.equal(report.summary.totalReasoningTokens, 15);
  assert.equal(report.summary.cacheHitRatio, 2900 / 5900);
  assert.deepEqual(report.daily, [{ date: '2026-12-17', sessions: 1, calls: 4, actualTokens: 1219, origTokens: 1369, savedTokens: 150, truncated: 1,
    inputTokens: 5900, cachedInputTokens: 2900, outputTokens: 180, reasoningTokens: 15 }]);
  assert.deepEqual(report.models.map((row: any) => [row.model, row.requests, row.sessions, row.inputTokens, row.cachedInputTokens, row.outputTokens, row.reasoningTokens]), [
    ['test', 3, 1, 3900, 2100, 150, 10], ['reasoning', 1, 1, 2000, 800, 30, 5],
  ]);
  assert.ok(Math.abs(report.models[0].tokenShare - (3900 + 150) / (5900 + 180)) < 1e-9);
  assert.ok(Math.abs(report.models[1].tokenShare - (2000 + 30) / (5900 + 180)) < 1e-9);
  assert.equal(report.projects[0].label, 'project');
  assert.equal(report.projects[0].inputTokens, 5900);
  assert.equal(report.projects[0].cachedInputTokens, 2900);
  assert.equal(report.projects[0].compactions, 1);

  const detail = await usage.fetch('usage-session', { sessionId }) as Record<string, any>;
  assert.equal(detail.session.title, 'Please inspect the project status.');
  assert.equal(detail.session.projectLabel, 'project');
  assert.deepEqual(detail.session.models, ['test', 'reasoning']);
  assert.equal(detail.session.inputTokens, 5900);
  assert.equal(detail.session.cachedInputTokens, 2900);
  assert.equal(detail.session.cacheHitRatio, 2900 / 5900);
  const byId = Object.fromEntries(detail.calls.map((call: any) => [call.callId, call]));
  assert.equal(byId.call_1.tokenSource, 'logged');
  assert.equal(byId.call_1.actualTokens, 100);
  assert.equal(byId.call_2.tokenSource, 'context_delta');
  assert.equal(byId.call_2.actualTokens, 350);
  assert.equal(byId.call_2.savedTokens, 150);
  assert.equal(byId.call_img.tokenSource, 'image');
  assert.equal(byId.call_img.actualTokens, 765);
  assert.equal(byId.call_img.images, 1);
  assert.equal(byId.call_exec.tool, 'exec');
  assert.equal(byId.call_exec.nestedTools, 'exec_command');
  assert.equal(byId.call_exec.tokenSource, 'estimated');
  assert.equal(byId.call_exec.actualTokens, 4);

  assert.equal(detail.context.length, 4);
  assert.equal(detail.context[0].contextWindow, 237500);
  assert.equal(detail.context[0].cachedRatio, 0.5);
  assert.equal(detail.context[3].compaction, true);
  assert.equal(detail.context[3].inputDeltaTokens, 460);

  const commandKeys = detail.commands.map((row: any) => row.signature).sort();
  assert.deepEqual(commandKeys, ['git status --short', 'rg -n', 'sed -n']);
});

test('usage discovery honors date, project, archived, and session filters', async t => {
  const usage = setup(t);
  const activeOnly = await usage.fetch('usage-report', { limit: 10 }) as Record<string, any>;
  assert.equal(activeOnly.summary.sessions, 1);
  const withArchived = await usage.fetch('usage-report', { limit: 10, includeArchived: true }) as Record<string, any>;
  assert.equal(withArchived.summary.sessions, 2);
  const limited = await usage.fetch('usage-report', { limit: 1, includeArchived: true }) as Record<string, any>;
  assert.equal(limited.summary.sessions, 1);
  assert.equal(limited.summary.matchedSessions, 2);
  const byDate = await usage.fetch('usage-report', { limit: 10, since: '2026-12-18' }) as Record<string, any>;
  assert.equal(byDate.summary.sessions, 0);
  const byProject = await usage.fetch('usage-report', { limit: 10, project: 'nomatch' }) as Record<string, any>;
  assert.equal(byProject.summary.sessions, 0);
  const byPrefix = await usage.fetch('usage-report', { limit: 10, includeArchived: true, sessionId: sessionId.slice(0, 8) }) as Record<string, any>;
  assert.equal(byPrefix.summary.sessions, 1);
});

test('usage query groups, filters, and sorts arbitrary fields', async t => {
  const usage = setup(t);
  const byTool = await usage.fetch('usage-query', { table: 'calls', groupBy: ['tool'], sort: 'actualTokens' }) as Record<string, any>;
  assert.deepEqual(byTool.rows.map((row: any) => [row.tool, row.calls, row.actualTokens]), [
    ['view_image', 1, 765], ['exec_command', 2, 450], ['exec', 1, 4],
  ]);
  assert.equal(byTool.totalRows, 4);

  const filtered = await usage.fetch('usage-query', {
    table: 'calls', groupBy: 'primaryCommand', filter: ['tool=exec_command', 'actualTokens>=300'],
  }) as Record<string, any>;
  assert.equal(filtered.totalRows, 1);
  assert.equal(filtered.rows[0].primaryCommand, 'rg');
  assert.equal(filtered.rows[0].actualTokens, 350);

  const multi = await usage.fetch('usage-query', {
    table: 'commands', groupBy: ['command', 'isPrimary'],
  }) as Record<string, any>;
  assert.equal(multi.totalRows, 3);
  assert.ok(multi.rows.every((row: any) => row.isPrimary === 'true'));
});

test('session_index.jsonl resolves renamed thread titles before fallback text', async t => {
  const home = mkdtempSync(join(tmpdir(), 'yard-usage-index-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const dir = join(home, 'sessions', '2026', '12', '17');
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `rollout-2026-12-17T10-00-00-${sessionId}.jsonl`), fixtureLines(sessionId, true).join('\n') + '\n');
  writeFileSync(join(home, 'session_index.jsonl'), [
    JSON.stringify({ id: sessionId, thread_name: 'Old title' }),
    JSON.stringify({ id: sessionId, thread_name: 'Renamed title' }),
  ].join('\n') + '\n');
  const usage = createUsage({ codexHome: home });
  const detail = await usage.fetch('usage-session', { sessionId }) as Record<string, any>;
  assert.equal(detail.session.title, 'Renamed title');
});

test('shell command splitting skips heredoc bodies and redirect targets', async t => {
  const home = mkdtempSync(join(tmpdir(), 'yard-usage-heredoc-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const dir = join(home, 'sessions', '2026', '12', '17');
  mkdirSync(dir, { recursive: true });
  const id = '33333333-3333-3333-3333-333333333333';
  const lines = [
    { timestamp: '2026-12-17T11:00:00.000Z', type: 'session_meta', payload: { id, timestamp: '2026-12-17T11:00:00.000Z', cwd: '/tmp/p' } },
    { timestamp: '2026-12-17T11:00:01.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'c1', name: 'exec_command',
      arguments: JSON.stringify({ cmd: "cat <<'EOF' > out.txt\nhello\nEOF\npython3 - <<'PY'\nprint('x')\nPY", workdir: '/tmp/p' }) } },
    { timestamp: '2026-12-17T11:00:01.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'c1',
      output: 'Chunk ID: c\nOriginal token count: 20\nOutput:\nok' } },
  ];
  writeFileSync(join(dir, `rollout-2026-12-17T11-00-00-${id}.jsonl`), lines.map(line => JSON.stringify(line)).join('\n') + '\n');
  const usage = createUsage({ codexHome: home });
  const detail = await usage.fetch('usage-session', { sessionId: id }) as Record<string, any>;
  assert.deepEqual(detail.commands.map((row: any) => row.command), ['cat', 'python3']);
  assert.equal(detail.calls[0].nCommands, 2);
});

test('harness diagnostics calculate long-window pricing and noise metrics', async t => {
  const home = mkdtempSync(join(tmpdir(), 'yard-harness-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const dir = join(home, 'sessions', '2026', '12', '23');
  mkdirSync(dir, { recursive: true });
  const id = '44444444-4444-4444-4444-444444444444';
  const lines: unknown[] = [
    { timestamp: '2026-12-23T10:00:00.000Z', type: 'session_meta', payload: { id, timestamp: '2026-12-23T10:00:00.000Z', cwd: '/tmp/project' } },
    { timestamp: '2026-12-23T10:00:01.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'poll', name: 'write_stdin', arguments: JSON.stringify({ chars: '', yield_time_ms: 500 }) } },
    { timestamp: '2026-12-23T10:00:01.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'poll', output: 'Output:\n' } },
    { timestamp: '2026-12-23T10:00:02.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'read', name: 'exec_command', arguments: JSON.stringify({ cmd: 'sed -n 1,20p src/index.ts', workdir: '/tmp/project' }) } },
    { timestamp: '2026-12-23T10:00:02.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'read', output: 'Output:\nhello' } },
    { timestamp: '2026-12-23T10:00:02.200Z', type: 'token_usage_record', payload: { response_id: 'long-1', model: 'gpt-6.2-sol', usage: { input_tokens: 300000, cached_input_tokens: 100000, output_tokens: 100, reasoning_output_tokens: 50 } } },
    { timestamp: '2026-12-23T10:00:03.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'search', name: 'exec_command', arguments: JSON.stringify({ cmd: 'rg -n foo src/index.ts', workdir: '/tmp/project' }) } },
    { timestamp: '2026-12-23T10:00:03.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'search', output: 'Warning: truncated output\nOriginal token count: 100\nOutput:\nfoo' } },
    { timestamp: '2026-12-23T10:00:03.200Z', type: 'token_usage_record', payload: { response_id: 'long-2', model: 'gpt-6.2-sol', usage: { input_tokens: 301000, cached_input_tokens: 100000, output_tokens: 100, reasoning_output_tokens: 50 } } },
    { timestamp: '2026-12-23T10:00:04.000Z', type: 'compacted', payload: {} },
    { timestamp: '2026-12-23T10:00:05.000Z', type: 'response_item', payload: { type: 'function_call', call_id: 'reread', name: 'exec_command', arguments: JSON.stringify({ cmd: 'sed -n 1,20p src/index.ts', workdir: '/tmp/project' }) } },
    { timestamp: '2026-12-23T10:00:05.100Z', type: 'response_item', payload: { type: 'function_call_output', call_id: 'reread', output: 'Output:\nhello' } },
    { timestamp: '2026-12-23T10:00:05.200Z', type: 'token_usage_record', payload: { response_id: 'long-3', model: 'gpt-6.2-sol', usage: { input_tokens: 302000, cached_input_tokens: 100000, output_tokens: 100, reasoning_output_tokens: 50 } } },
  ];
  writeFileSync(join(dir, `rollout-2026-12-23T10-00-00-${id}.jsonl`), lines.map(line => JSON.stringify(line)).join('\n') + '\n');
  const report = await createUsage({ codexHome: home }).fetch('usage-report', { limit: 10, since: '2026-12-23' }) as any;
  assert.equal(report.summary.cost.longContextRequests, 3);
  assert.ok(Math.abs(report.summary.estimatedCostUsd - (0.8 + 0.02 + 0.0015 + 0.804 + 0.02 + 0.0015 + 0.808 + 0.02 + 0.0015)) < 1e-9);
  assert.equal(report.summary.harness.idlePollCount, 1);
  assert.equal(report.summary.harness.effectiveActions, 3);
  assert.equal(report.summary.harness.truncationRate, 1 / 4);
  assert.equal(report.summary.harness.readAfterTruncationRate, 1);
  assert.ok(report.summary.harness.compactionAmnesiaRate >= 0);
  assert.equal(report.models[0].cost.longContextRequests, 3);
  const split = await createUsage({ codexHome: home }).fetch('usage-report', { limit: 10, since: '2026-12-23', splitPoints: ['2026-12-23T10:00:03Z'] }) as any;
  assert.equal(split.comparisons.length, 2);
});

test('harness stages use ordered file state and aggregate only observed denominators', async t => {
  const home = mkdtempSync(join(tmpdir(), 'yard-harness-aggregate-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const dir = join(home, 'sessions', '2026', '12', '24');
  mkdirSync(dir, { recursive: true });
  const writeSession = (id: string, compact: boolean, twoReads: boolean) => {
    const base = `2026-12-24T10:${id.slice(-2)}:00.000Z`;
    const lines: unknown[] = [
      { timestamp: base, type: 'session_meta', payload: { id, timestamp: base, cwd: '/tmp/project' } },
      { timestamp: `2026-12-24T10:${id.slice(-2)}:01.000Z`, type: 'response_item', payload: { type: 'function_call', call_id: 'read1', name: 'exec_command', arguments: JSON.stringify({ cmd: 'cat src/a.ts', workdir: '/tmp/project' }) } },
      { timestamp: `2026-12-24T10:${id.slice(-2)}:01.100Z`, type: 'response_item', payload: { type: 'function_call_output', call_id: 'read1', output: 'Output:\nhello' } },
      { timestamp: `2026-12-24T10:${id.slice(-2)}:01.200Z`, type: 'token_usage_record', payload: { response_id: `${id}-1`, model: 'deepseek-flash', usage: { input_tokens: 1000, cached_input_tokens: 0, output_tokens: 10, reasoning_output_tokens: 2 } } },
    ];
    if (compact) lines.push({ timestamp: `2026-12-24T10:${id.slice(-2)}:02.000Z`, type: 'compacted', payload: {} });
    if (twoReads || compact) {
      lines.push(
        { timestamp: `2026-12-24T10:${id.slice(-2)}:03.000Z`, type: 'response_item', payload: { type: 'function_call', call_id: 'read2', name: 'exec_command', arguments: JSON.stringify({ cmd: 'cat src/a.ts', workdir: '/tmp/project' }) } },
        { timestamp: `2026-12-24T10:${id.slice(-2)}:03.100Z`, type: 'response_item', payload: { type: 'function_call_output', call_id: 'read2', output: 'Output:\nhello' } },
        { timestamp: `2026-12-24T10:${id.slice(-2)}:03.200Z`, type: 'token_usage_record', payload: { response_id: `${id}-2`, model: 'deepseek-flash', usage: { input_tokens: 1100, cached_input_tokens: 0, output_tokens: 10, reasoning_output_tokens: 2 } } },
      );
    }
    writeFileSync(join(dir, `rollout-2026-12-24T10-${id.slice(-2)}-00-${id}.jsonl`), lines.map(line => JSON.stringify(line)).join('\n') + '\n');
  };
  const amnesiaId = '55555555-5555-5555-5555-555555555501';
  writeSession(amnesiaId, true, false);
  const repeatedId = '55555555-5555-5555-5555-555555555502';
  writeSession(repeatedId, false, true);
  for (let index = 3; index <= 12; index++) writeSession(`55555555-5555-5555-5555-5555555555${String(index).padStart(2, '0')}`, false, false);
  const usage = createUsage({ codexHome: home });
  const report = await usage.fetch('usage-report', { limit: 50, since: '2026-12-24' }) as any;
  const repeated = report.sessions.find((session: any) => session.id === repeatedId);
  assert.equal(repeated.harness.stages.find((stage: any) => stage.stage === 'S0').unmodifiedRereadRatio, .5);
  assert.equal(report.harness.stages.find((stage: any) => stage.stage === 'S1').unmodifiedRereadRatio, 1);
  assert.equal(report.harness.compactionAmnesiaRate, 1);
  assert.equal(report.summary.cost.unpricedRequests, 0);
});
