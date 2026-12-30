import assert from 'node:assert/strict';
import test from 'node:test';
import {
  markPanelFileTabDirty,
  openFileInPanelTabs,
  orderRestoredTabs,
  restorePanelFileTabs,
  serializePanelFileTab,
  syncPanelFileTabRoots,
  type PanelFileTab,
} from '../../packages/web-ui/src/features/conversation/panel-tabs-model.ts';

test('serializePanelFileTab and restorePanelFileTabs round-trip opened files across session switches', () => {
  let state = openFileInPanelTabs<{ id: string; tool: PanelFileTab }>(
    { tabs: [], activeSurface: 'main', tabVisible: false },
    {
      path: '/workspace/src/alpha.ts',
      name: 'alpha.ts',
      preview: 'text',
      line: 12,
      endLine: 18,
    },
    { mode: 'pinned', revealTree: true, hostId: 'local', cwd: '/workspace', nonce: 10 },
    () => 'tab-alpha',
  );
  state = openFileInPanelTabs(
    state,
    {
      path: '/remote/docs/report.pdf',
      name: 'report.pdf',
      preview: 'pdf',
      artifact: { label: 'Page 2', target: { artifactKind: 'document', pageNumber: 2 } },
    },
    { mode: 'preview', hostId: 'ssh:dev', cwd: '/workspace', nonce: 20 },
    () => 'tab-report',
  );

  const persisted = state.tabs.flatMap(tab => tab.tool.kind === 'file'
    ? [serializePanelFileTab(tab.id, tab.tool as PanelFileTab)!]
    : []);
  assert.equal(persisted.length, 2);

  const restoredWithoutCwd = restorePanelFileTabs(persisted, 'local');
  assert.equal(restoredWithoutCwd.length, 2);
  assert.deepEqual(restoredWithoutCwd[0], {
    id: 'tab-alpha',
    tool: {
      kind: 'file',
      file: {
        path: '/workspace/src/alpha.ts',
        name: 'alpha.ts',
        preview: 'text',
        line: 12,
        endLine: 18,
      },
      hostId: 'local',
      root: '/workspace/src',
      isPreview: false,
      showTree: true,
      locateNonce: 0,
    },
  });
  assert.deepEqual(restoredWithoutCwd[1], {
    id: 'tab-report',
    tool: {
      kind: 'file',
      file: {
        path: '/remote/docs/report.pdf',
        name: 'report.pdf',
        preview: 'pdf',
        artifact: { label: 'Page 2', target: { artifactKind: 'document', pageNumber: 2 } },
      },
      hostId: 'ssh:dev',
      root: '/remote/docs',
      isPreview: true,
      showTree: false,
      locateNonce: 0,
    },
  });

  // Once thread cwd resolves, local file tabs upgrade root while remote tabs stay scoped to their own host.
  const synced = syncPanelFileTabRoots(restoredWithoutCwd, 'local', '/workspace');
  assert.equal(synced[0]?.tool.root, '/workspace');
  assert.equal(synced[1]?.tool.root, '/remote/docs');
  assert.equal(syncPanelFileTabRoots(synced, 'local', '/workspace'), synced, 'no-op sync must preserve reference');
});

test('syncPanelFileTabRoots never resets root for dirty file tabs', () => {
  const restored = restorePanelFileTabs([{
    id: 'tab-dirty',
    file: { path: '/workspace/src/notes.md', name: 'notes.md', preview: 'text' },
    hostId: 'local',
    isPreview: false,
  }], 'local');
  const dirty = markPanelFileTabDirty(restored, 'tab-dirty', true);
  const synced = syncPanelFileTabRoots(dirty, 'local', '/workspace');
  assert.equal(synced, dirty);
  assert.equal(synced[0]?.tool.root, '/workspace/src');
});

test('serializePanelFileTab and restorePanelFileTabs sanitize untrusted or legacy storage entries', () => {
  const serializedImage = serializePanelFileTab('tab-img', {
    kind: 'file',
    file: {
      path: '/workspace/img.png',
      name: 'img.png',
      preview: 'image',
      url: 'data:image/png;base64,AAAA',
    },
    hostId: 'local',
    root: '/workspace',
    isPreview: true,
    locateNonce: 1,
  });
  assert.equal(serializedImage?.file.url, undefined, 'data URLs must not bloat persisted storage');

  const serializedRemoteImage = serializePanelFileTab('tab-remote-img', {
    kind: 'file',
    file: {
      path: '/workspace/remote.png',
      name: 'remote.png',
      preview: 'image',
      url: 'https://example.com/remote.png',
    },
    hostId: 'local',
    root: '/workspace',
    isPreview: false,
    locateNonce: 2,
  });
  assert.equal(serializedRemoteImage?.file.url, 'https://example.com/remote.png');

  const restored = restorePanelFileTabs([
    null,
    { id: '', file: { path: '/workspace/a.ts' } },
    { id: 'bad-path', file: { path: '/workspace/bad\u0000file.ts' } },
    { id: 'tab-bin', file: { path: '/workspace/archive.bin', preview: null } },
    { id: 'tab-md', file: { path: '/workspace/README.md' } },
    { id: 'tab-md', file: { path: '/workspace/other.md' } },
    { id: 'tab-md-dup', file: { path: '/workspace/README.md/' } },
  ], 'local', '/workspace');

  assert.deepEqual(restored.map(tab => ({
    id: tab.id,
    name: tab.tool.file.name,
    preview: tab.tool.file.preview,
    root: tab.tool.root,
  })), [
    { id: 'tab-bin', name: 'archive.bin', preview: null, root: '/workspace' },
    { id: 'tab-md', name: 'README.md', preview: 'text', root: '/workspace' },
  ]);
});

test('orderRestoredTabs preserves saved tab order and appends unindexed tabs', () => {
  const tabs = [
    { id: 'browser-1' },
    { id: 'new-1' },
    { id: 'file-a' },
    { id: 'file-b' },
    { id: 'extra-1' },
  ];
  assert.deepEqual(
    orderRestoredTabs(tabs, ['file-b', 'browser-1', 'file-a', 'new-1']).map(tab => tab.id),
    ['file-b', 'browser-1', 'file-a', 'new-1', 'extra-1'],
  );
  assert.deepEqual(orderRestoredTabs(tabs, undefined).map(tab => tab.id), tabs.map(tab => tab.id));
});
