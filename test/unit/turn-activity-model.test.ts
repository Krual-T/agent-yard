import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  isStandaloneSummaryTool,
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
