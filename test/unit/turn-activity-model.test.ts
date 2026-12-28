import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  formatStepDuration,
  isFailedToolItem,
  isStandaloneSummaryTool,
  itemElapsedMs,
  resolveActivityGroupOpen,
  shouldAutoExpandActivityGroup,
  shouldExpandToolContentOnly,
} from '../../packages/web-ui/src/features/tools/turn-activity-model.ts';

const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });

test('isStandaloneSummaryTool matches Codex App I3PO.P single-tool unwrapping rules', () => {
  // Single finished tools in summary state unwrap to standalone rows (no redundant ActivityGroup layer).
  assert.equal(isStandaloneSummaryTool([item('c1', 'commandExecution', { status: 'completed', commandActions: [{ type: 'read', name: 'a.ts', path: 'a.ts' }] })], 'summary'), true);
  assert.equal(isStandaloneSummaryTool([item('c2', 'commandExecution', { status: 'failed' })], 'summary'), true);
  assert.equal(isStandaloneSummaryTool([item('m1', 'mcpToolCall', { status: 'completed', server: 'mneme', tool: 'search' })], 'summary'), true);
  assert.equal(isStandaloneSummaryTool([item('d1', 'dynamicToolCall', { status: 'completed', tool: 'lookup' })], 'summary'), true);
  assert.equal(isStandaloneSummaryTool([item('f1', 'fileChange', { status: 'completed', changes: [{ path: 'a.ts' }] })], 'summary'), true);

  // Web searches always render standalone, even while active.
  assert.equal(isStandaloneSummaryTool([item('w1', 'webSearch', { status: 'inProgress', query: 'codex' })], 'active'), true);

  // Multi-file patches, visualization patches, running tools, active phase, and multi-item groups stay grouped.
  assert.equal(isStandaloneSummaryTool([item('f2', 'fileChange', { status: 'completed', changes: [{ path: 'a.ts' }, { path: 'b.ts' }] })], 'summary'), false);
  assert.equal(isStandaloneSummaryTool([item('fv', 'fileChange', { status: 'completed', changes: [{ path: 'a.ts' }], visualizationActivities: [{ path: 'v.png' }] })], 'summary'), false);
  assert.equal(isStandaloneSummaryTool([item('c3', 'commandExecution', { status: 'inProgress' })], 'summary'), false);
  assert.equal(isStandaloneSummaryTool([item('c4', 'commandExecution', { status: 'inProgress' })], 'active'), false);
  assert.equal(isStandaloneSummaryTool([
    item('c1', 'commandExecution', { status: 'completed' }),
    item('c2', 'commandExecution', { status: 'completed' }),
  ], 'summary'), false);
});

test('shouldExpandToolContentOnly avoids nested duplicate headers for single wrapped tools', () => {
  // A single live command/MCP call or multi-file patch expands directly to tool details.
  assert.equal(shouldExpandToolContentOnly([item('c1', 'commandExecution', { status: 'inProgress' })], 'active'), true);
  assert.equal(shouldExpandToolContentOnly([item('m1', 'mcpToolCall', { status: 'inProgress' })], 'active'), true);
  assert.equal(shouldExpandToolContentOnly([item('f2', 'fileChange', { status: 'completed', changes: [{ path: 'a.ts' }, { path: 'b.ts' }] })], 'summary'), true);

  // Standalone tools and multi-tool groups do not use content-only expansion.
  assert.equal(shouldExpandToolContentOnly([item('c1', 'commandExecution', { status: 'completed' })], 'summary'), false);
  assert.equal(shouldExpandToolContentOnly([item('w1', 'webSearch', { status: 'inProgress' })], 'active'), false);
  assert.equal(shouldExpandToolContentOnly([
    item('c1', 'commandExecution', { status: 'completed' }),
    item('c2', 'commandExecution', { status: 'inProgress' }),
  ], 'active'), false);
});

test('shouldAutoExpandActivityGroup opens only multi-tool groups while live and collapses in summary', () => {
  const singleLive = [item('c1', 'commandExecution', { status: 'inProgress' })];
  const multiLive = [
    item('c1', 'commandExecution', { status: 'completed' }),
    item('c2', 'commandExecution', { status: 'inProgress' }),
  ];

  // Single running tool stays collapsed so raw shell/JSON outputs do not pop open unrequested.
  assert.equal(shouldAutoExpandActivityGroup(singleLive, 'active'), false);
  assert.equal(shouldAutoExpandActivityGroup(singleLive, 'thinking'), false);
  assert.equal(shouldAutoExpandActivityGroup(singleLive, 'summary'), false);

  // Consecutive tool groups stay open across active and between-tool thinking, then auto-collapse in summary.
  assert.equal(shouldAutoExpandActivityGroup(multiLive, 'active'), true);
  assert.equal(shouldAutoExpandActivityGroup(multiLive, 'thinking'), true);
  assert.equal(shouldAutoExpandActivityGroup(multiLive, 'summary'), false);
});

test('resolveActivityGroupOpen isolates manual overrides per phase bucket and protects inspected children', () => {
  const multiLive = [
    item('c1', 'commandExecution', { status: 'completed' }),
    item('c2', 'commandExecution', { status: 'inProgress' }),
  ];

  // Default behavior: auto-open live, auto-collapse summary.
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'active' }), true);
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'thinking' }), true);
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'summary' }), false);

  // Manual collapse while live sticks across active -> thinking, then summary naturally remains collapsed.
  const collapsedLive = { bucket: 'live' as const, open: false };
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'active', override: collapsedLive }), false);
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'thinking', override: collapsedLive }), false);
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'summary', override: collapsedLive }), false);

  // Manual expand in live does not leak into summary once the group finishes.
  const expandedLive = { bucket: 'live' as const, open: true };
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'summary', override: expandedLive }), false);

  // If the user opened a child tool inside the group, keep the group open on completion unless explicitly closed.
  assert.equal(resolveActivityGroupOpen({ items: multiLive, phase: 'summary', childInspected: true }), true);
  assert.equal(
    resolveActivityGroupOpen({ items: multiLive, phase: 'summary', childInspected: true, override: { bucket: 'summary', open: false } }),
    false,
  );

  // Manual expand in summary works as expected.
  assert.equal(
    resolveActivityGroupOpen({ items: multiLive, phase: 'summary', override: { bucket: 'summary', open: true } }),
    true,
  );
});

test('isFailedToolItem flags explicit failures, non-zero exit codes, and MCP errors', () => {
  assert.equal(isFailedToolItem(item('c1', 'commandExecution', { status: 'failed' })), true);
  assert.equal(isFailedToolItem(item('c2', 'commandExecution', { status: 'completed', exitCode: 1 })), true);
  assert.equal(isFailedToolItem(item('c3', 'commandExecution', { status: 'completed', exitCode: 0 })), false);
  assert.equal(isFailedToolItem(item('m1', 'mcpToolCall', { status: 'completed', error: { message: 'boom' } })), true);
  assert.equal(isFailedToolItem(item('m2', 'mcpToolCall', { status: 'completed', result: { isError: true } })), true);
  assert.equal(isFailedToolItem(item('m3', 'mcpToolCall', { status: 'completed', result: { content: [] } })), false);
});

test('itemElapsedMs and formatStepDuration surface only meaningful step durations (>= 3s)', () => {
  const now = 100_000;
  assert.equal(itemElapsedMs(item('c1', 'commandExecution', { status: 'inProgress', startedAtMs: 96_000 }), now), 4_000);
  assert.equal(formatStepDuration(itemElapsedMs(item('c1', 'commandExecution', { status: 'inProgress', startedAtMs: 96_000 }), now)), '4s');
  assert.equal(formatStepDuration(itemElapsedMs(item('c2', 'commandExecution', { status: 'inProgress', startedAtMs: 98_500 }), now)), null);
  assert.equal(formatStepDuration(itemElapsedMs(item('c3', 'commandExecution', { status: 'completed', durationMs: 65_000 }), now)), '1m 5s');
  assert.equal(formatStepDuration(itemElapsedMs(item('c4', 'commandExecution', { status: 'completed', durationMs: 1_200 }), now)), null);
  assert.equal(itemElapsedMs(item('c5', 'commandExecution', { status: 'inProgress' }), now), null);
});
