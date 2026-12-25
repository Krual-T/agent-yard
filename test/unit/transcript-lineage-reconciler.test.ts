import assert from 'node:assert/strict';
import { appendFile, mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import type { ThreadLineageRef } from '@agent-yard/protocol';
import { ThreadLineageStore } from '../../packages/host-server/src/features/sidebar/thread-lineage-store.ts';
import {
  TranscriptLineageReconciler,
  type ReconcileTranscriptOptions,
} from '../../packages/host-server/src/features/sidebar/transcript-lineage-reconciler.ts';

function ref(engine: ThreadLineageRef['engine'], id: string, hostId = 'local'): ThreadLineageRef {
  return { engine, hostId, id };
}

function mcpToolCall(toolName: 'yard_create_thread' | 'yard_send_message') {
  return {
    name: 'call_mcp_tool',
    args: {
      ServerName: JSON.stringify('yard'),
      ToolName: JSON.stringify(toolName),
      Arguments: JSON.stringify({ prompt: 'fixture' }),
    },
  };
}

function directToolCall(name: 'yard_create_thread' | 'mcp_yard_yard_create_thread') {
  return { name, args: { prompt: 'fixture' } };
}

function planner(toolCalls: readonly unknown[]): string {
  return JSON.stringify({ type: 'PLANNER_RESPONSE', tool_calls: toolCalls });
}

function generic(content: string, extra: Record<string, unknown> = {}): string {
  return JSON.stringify({ type: 'GENERIC', content, ...extra });
}

function childResult(
  threadId: string,
  options: { harness?: string; hostId?: string; truncated?: boolean } = {},
): string {
  const body = JSON.stringify({
    harness: options.harness ?? 'codex',
    hostId: options.hostId ?? 'local',
    threadId,
    title: 'Worker fixture',
    cwd: '/workspace',
    route: `/local/${threadId}`,
    status: 'running',
  });
  return `Created At: 2026-12-25T14:34:43+08:00\nCompleted At: 2026-12-25T14:35:00+08:00\n${options.truncated ? body.slice(0, -1) : body}`;
}

function transcriptPath(geminiDir: string, conversationId: string): string {
  return join(
    geminiDir,
    'antigravity-cli',
    'brain',
    conversationId,
    '.system_generated',
    'logs',
    'transcript.jsonl',
  );
}

async function writeTranscript(geminiDir: string, conversationId: string, lines: readonly string[]) {
  const path = transcriptPath(geminiDir, conversationId);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, lines.join('\n') + '\n', 'utf8');
  return path;
}

function reconcilerOptions(
  geminiDir: string,
  lineageStore: ThreadLineageStore,
  changed: { count: number },
) {
  return {
    geminiDir,
    lineageStore,
    onChanged: () => { changed.count++; },
  };
}

test('reconciles only yard_create_thread by tool-call index and never lets yard_send_message rewrite the edge', async t => {
  const geminiDir = await mkdtemp(join(tmpdir(), 'yard-transcript-gemini-'));
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-transcript-data-'));
  t.after(async () => {
    await rm(geminiDir, { recursive: true, force: true });
    await rm(dataDir, { recursive: true, force: true });
  });

  // Create the misleading send-message transcript first. A shape-only parser
  // would incorrectly make this the parent, so the expected edge proves the
  // tool name and positional GENERIC match are both enforced.
  await writeTranscript(geminiDir, 'conv-B', [
    planner([mcpToolCall('yard_send_message')]),
    generic(childResult('worker-1')),
  ]);
  await writeTranscript(geminiDir, 'conv-A', [
    planner([
      { name: 'update_focus', args: { focus: 'fixture' } },
      mcpToolCall('yard_create_thread'),
    ]),
    generic('Created At: fixture\nCompleted At: fixture\nOK'),
    generic(childResult('worker-1'), { truncated_fields: ['content'] }),
  ]);
  await writeTranscript(geminiDir, 'conv-C', [
    planner([directToolCall('mcp_yard_yard_create_thread')]),
    generic(childResult('worker-direct')),
  ]);

  const store = new ThreadLineageStore(dataDir);
  const changed = { count: 0 };
  const reconciler = new TranscriptLineageReconciler(reconcilerOptions(geminiDir, store, changed));
  t.after(() => reconciler.close());

  assert.equal(await reconciler.reconcile(), 2);
  assert.deepEqual(store.parentOf(ref('codex', 'worker-1')), ref('acp', 'conv-A'));
  assert.deepEqual(store.parentOf(ref('codex', 'worker-direct')), ref('acp', 'conv-C'));
  assert.equal(changed.count, 1);

  // The second pass is a no-op and must not broadcast another sidebar change.
  assert.equal(await reconciler.reconcile(), 0);
  assert.equal(changed.count, 1);
});

test('keeps an incomplete planner pending and catches a later truncated GENERIC result', async t => {
  const geminiDir = await mkdtemp(join(tmpdir(), 'yard-transcript-incremental-gemini-'));
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-transcript-incremental-data-'));
  t.after(async () => {
    await rm(geminiDir, { recursive: true, force: true });
    await rm(dataDir, { recursive: true, force: true });
  });

  const path = await writeTranscript(geminiDir, 'conv-A', [
    planner([mcpToolCall('yard_create_thread')]),
  ]);
  const store = new ThreadLineageStore(dataDir);
  const reconciler = new TranscriptLineageReconciler({
    geminiDir,
    lineageStore: store,
  });
  t.after(() => reconciler.close());

  assert.equal(await reconciler.reconcile(), 0);
  assert.equal(store.parentOf(ref('codex', 'worker-2')), undefined);

  await appendFile(path, generic(childResult('worker-2', { truncated: true })) + '\n', 'utf8');
  assert.equal(await reconciler.reconcile(), 1);
  assert.deepEqual(store.parentOf(ref('codex', 'worker-2')), ref('acp', 'conv-A'));
});

test('preserves explicit parents, skips self-links, survives corrupt rows, and honors recent-window scans', async t => {
  const geminiDir = await mkdtemp(join(tmpdir(), 'yard-transcript-boundary-gemini-'));
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-transcript-boundary-data-'));
  t.after(async () => {
    await rm(geminiDir, { recursive: true, force: true });
    await rm(dataDir, { recursive: true, force: true });
  });

  const store = new ThreadLineageStore(dataDir);
  store.link(ref('codex', 'worker-explicit'), ref('codex', 'explicit-parent'));
  await store.flush();

  const path = await writeTranscript(geminiDir, 'conv-A', [
    '{this is not a JSON row}',
    planner([
      mcpToolCall('yard_create_thread'),
      mcpToolCall('yard_create_thread'),
      mcpToolCall('yard_create_thread'),
    ]),
    generic(childResult('worker-explicit')),
    generic(childResult('conv-A', { harness: 'acp' })),
    generic('Created At: fixture\nEncountered error in step execution: MCP tool call timed out'),
  ]);

  const changed = { count: 0 };
  const reconciler = new TranscriptLineageReconciler(reconcilerOptions(geminiDir, store, changed));
  t.after(() => reconciler.close());

  const nowMs = Date.now();
  const old = new Date(nowMs - 10 * 60_000);
  await utimes(path, old, old);
  const recent: ReconcileTranscriptOptions = { recentWindowMs: 60_000, nowMs };
  assert.equal(await reconciler.reconcile(recent), 0);
  assert.deepEqual(store.parentOf(ref('codex', 'worker-explicit')), ref('codex', 'explicit-parent'));

  assert.equal(await reconciler.reconcile(), 0);
  assert.deepEqual(store.parentOf(ref('codex', 'worker-explicit')), ref('codex', 'explicit-parent'));
  assert.equal(store.parentOf(ref('acp', 'conv-A')), undefined);
  assert.equal(changed.count, 0);
});

test('recognizes safe brain conversation path segments without allowing traversal', async t => {
  const geminiDir = await mkdtemp(join(tmpdir(), 'yard-transcript-brain-gemini-'));
  const dataDir = await mkdtemp(join(tmpdir(), 'yard-transcript-brain-data-'));
  t.after(async () => {
    await rm(geminiDir, { recursive: true, force: true });
    await rm(dataDir, { recursive: true, force: true });
  });

  await mkdir(join(geminiDir, 'antigravity-cli', 'brain', 'known-conversation'), { recursive: true });
  const reconciler = new TranscriptLineageReconciler({
    geminiDir,
    lineageStore: new ThreadLineageStore(dataDir),
  });
  t.after(() => reconciler.close());

  assert.equal(reconciler.hasBrainConversation('known-conversation'), true);
  assert.equal(reconciler.hasBrainConversation('missing-conversation'), false);
  assert.equal(reconciler.hasBrainConversation('../known-conversation'), false);
  assert.equal(reconciler.hasBrainConversation('nested/conversation'), false);
  assert.equal(reconciler.hasBrainConversation(''), false);

  const missing = new TranscriptLineageReconciler({
    geminiDir: join(geminiDir, 'does-not-exist'),
    lineageStore: new ThreadLineageStore(dataDir),
  });
  t.after(() => missing.close());
  assert.equal(await missing.reconcile(), 0);
});
