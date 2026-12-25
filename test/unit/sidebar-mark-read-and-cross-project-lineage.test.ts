import assert from 'node:assert/strict';
import { register } from 'node:module';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import type { StartupProject, StartupThread, ThreadLineageRef } from '@agent-yard/protocol';
import { groupSidebarLineage } from '@agent-yard/agent-core';
import { hiddenProjectsKey, projectVisibility, sidebarPreferences } from '../../packages/web-ui/src/features/sidebar/sidebar-preferences.ts';

interface MenuRecord {
  label: string;
  disabled: boolean;
  onSelect?: (...args: unknown[]) => void;
}

const menuState = { items: [] as MenuRecord[] };
const testGlobals = globalThis as typeof globalThis & { __yardTestMenuState?: typeof menuState };
testGlobals.__yardTestMenuState = menuState;

// Node's built-in test runner strips TypeScript but does not transform JSX.
// Register a tiny test-only loader so these two React components can be
// rendered through their real source without changing the repository toolchain.
// The menu primitive is reduced to inert buttons only to avoid browser popover
// APIs; callbacks and disabled state still come from the real sidebar code.
const esbuildUrl = `file://${join(process.cwd(), 'node_modules/esbuild/lib/main.js')}`;
const reactUrl = `file://${join(process.cwd(), 'node_modules/react/index.js')}`;
const menuStub = `
import * as React from ${JSON.stringify(reactUrl)};
function text(value) {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(text).join('');
  return value && value.props ? text(value.props.children) : '';
}
export function ToolMenu({ children, triggerButton }) {
  return React.createElement('div', null, triggerButton, children);
}
export function ToolMenuItem({ children, disabled, onSelect }) {
  globalThis.__yardTestMenuState?.items.push({
    label: text(children),
    disabled: disabled === true,
    onSelect,
  });
  return React.createElement('button', { disabled, onClick: onSelect }, children);
}
export function ToolSubmenu({ children, label }) {
  return React.createElement('div', { 'aria-label': label }, children);
}
`;
const loader = `
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transform } from ${JSON.stringify(esbuildUrl)};
const menuStub = ${JSON.stringify(menuStub)};
export async function resolve(specifier, context, nextResolve) {
  if (specifier.endsWith('/ui/new-tab-tools.tsx')) {
    return { url: 'data:text/javascript,' + encodeURIComponent(menuStub), shortCircuit: true };
  }
  return nextResolve(specifier, context);
}
export async function load(url, context, nextLoad) {
  if (url.endsWith('.css')) {
    return { format: 'module', source: 'export default {}', shortCircuit: true };
  }
  if (url.endsWith('.tsx')) {
    const filename = fileURLToPath(url);
    const source = await readFile(filename, 'utf8');
    const result = await transform(source, {
      loader: 'tsx',
      format: 'esm',
      jsx: 'automatic',
      sourcefile: filename,
    });
    return { format: 'module', source: result.code, shortCircuit: true };
  }
  return nextLoad(url, context);
}
`;
register(`data:text/javascript,${encodeURIComponent(loader)}`, { parentURL: import.meta.url });

function ref(engine: ThreadLineageRef['engine'], id: string, hostId = 'local'): ThreadLineageRef {
  return { engine, hostId, id };
}

function thread(
  id: string,
  overrides: Partial<StartupThread & { hostId: string }> = {},
): StartupThread & { hostId: string } {
  return {
    id,
    title: id,
    projectId: 'lifekernel',
    hostId: 'local',
    engine: 'codex',
    recencyAt: 1,
    ...overrides,
  };
}

function findMarkAllReadItem(): MenuRecord {
  const item = menuState.items.find(candidate => candidate.label.includes('Mark all as read'));
  assert.ok(item, 'expected a Mark all as read menu item');
  return item;
}

test('SidebarOptions exposes Mark all as read and disables it when the target has no unread chats', async () => {
  const { SidebarOptions } = await import('../../packages/web-ui/src/features/sidebar/sidebar-controls.tsx');
  let calls = 0;
  menuState.items = [];
  const options = SidebarOptions({
    kind: 'project',
    preferences: sidebarPreferences({}),
    change: () => {},
    markAllRead: () => { calls++; },
    hasUnread: true,
  });
  renderToStaticMarkup(options);
  const enabled = findMarkAllReadItem();
  assert.equal(enabled.disabled, false);
  enabled.onSelect?.();
  assert.equal(calls, 1);

  menuState.items = [];
  const disabledOptions = SidebarOptions({
    kind: 'connection',
    preferences: sidebarPreferences({}),
    change: () => {},
    markAllRead: () => { calls++; },
    hasUnread: false,
  });
  renderToStaticMarkup(disabledOptions);
  assert.equal(findMarkAllReadItem().disabled, true);
  assert.equal(calls, 1);
});

test('SidebarProjectRow renders a disabled or enabled read-all action from its unread state', async () => {
  const { SidebarProjectRow } = await import('../../packages/web-ui/src/features/sidebar/sidebar-project.tsx');
  let calls = 0;
  const project: StartupProject = { id: 'lifekernel', label: 'LifeKernel' };
  const props = {
    project,
    hostId: 'local',
    expanded: true,
    selected: false,
    toggle: () => {},
    update: async () => {},
    sections: [],
    setSections: () => {},
    onArchived: () => {},
    markRead: () => { calls++; },
    hasUnread: true,
  };

  menuState.items = [];
  renderToStaticMarkup(React.createElement(SidebarProjectRow, props));
  const enabled = findMarkAllReadItem();
  assert.equal(enabled.disabled, false);
  enabled.onSelect?.();
  assert.equal(calls, 1);

  menuState.items = [];
  renderToStaticMarkup(React.createElement(SidebarProjectRow, { ...props, hasUnread: false }));
  assert.equal(findMarkAllReadItem().disabled, true);
});

test('visible LifeKernel parent keeps a hidden cross-project ACP worker in the same lineage bucket', () => {
  const projects = [
    { hostId: 'local', id: 'lifekernel' },
    { hostId: 'local', id: 'agent-yard' },
  ];
  const visibility = projectVisibility({
    [hiddenProjectsKey]: ['/local/agent-yard'],
  }, projects);
  assert.equal(visibility.visible('local', 'lifekernel'), true);
  assert.equal(visibility.visible('local', 'agent-yard'), false);

  const parent = thread('P', { projectId: 'lifekernel', engine: 'codex', recencyAt: 10 });
  const child = thread('C', {
    projectId: 'agent-yard',
    engine: 'acp',
    harnessId: 'antigravity',
    recencyAt: 20,
    parentThread: ref('codex', 'P', 'local'),
  });

  // The web sidebar must retain this child after visibility projection so the
  // real lineage grouper can attach it to the visible parent.
  const [group] = groupSidebarLineage([parent, child]);
  assert.equal(group?.root.id, 'P');
  assert.deepEqual(group?.children.map(row => row.id), ['C']);
  assert.equal(group?.stats.total, 1);
});

test('lineage grouping keeps mixed Codex/ACP descendants under the highest visible root', () => {
  const parent = thread('P', { engine: 'acp', harnessId: 'antigravity', recencyAt: 5 });
  const codexChild = thread('C1', {
    engine: 'codex',
    projectId: 'agent-yard',
    recencyAt: 6,
    parentThread: ref('acp', 'P', 'local'),
  });
  const acpGrandchild = thread('C2', {
    engine: 'acp',
    harnessId: 'antigravity',
    projectId: 'agent-yard',
    recencyAt: 7,
    parentThread: ref('codex', 'C1', 'local'),
  });

  const groups = groupSidebarLineage([parent, codexChild, acpGrandchild]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.root.id, 'P');
  assert.deepEqual(groups[0]?.children.map(row => row.id), ['C2', 'C1']);
  assert.equal(groups[0]?.stats.total, 2);
});
