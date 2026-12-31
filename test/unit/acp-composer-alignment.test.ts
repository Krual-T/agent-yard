import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import type { Mark, Node as ProseMirrorNode } from 'prosemirror-model';
import { EditorState, TextSelection } from 'prosemirror-state';
import {
  latestAcpPlanProposal,
  type WorkspaceTurn,
} from '../../packages/agent-core/src/index.ts';
import {
  createAcpService,
  type AcpStreamPayload,
} from '../../packages/host-server/src/features/acp/acp-service.ts';
import {
  applyAcpSuggestionTransaction,
  buildAcpSkillItems,
  buildAcpSlashItems,
  firstEnabledSuggestionIndex,
  resolveAcpEnterAction,
  resolveAcpPastedText,
  resolveEnabledSuggestionIndex,
  stepEnabledSuggestionIndex,
} from '../../packages/web-ui/src/features/acp/acp-composer-commands.ts';
import {
  promptContent,
  promptSchema,
  serializeAcpPrompt,
} from '../../packages/web-ui/src/features/composer/prompt-editor.ts';
import { skillMentionMarkup } from '../../packages/web-ui/src/features/composer/composer-input.ts';
import { pluginMentionMarkup } from '../../packages/web-ui/src/features/outputs/output-types.ts';

function workspaceTurn(
  id: string,
  status: string,
  items: readonly Record<string, unknown>[] = [],
  extra: Record<string, unknown> = {},
): WorkspaceTurn {
  return { id, status, items, ...extra } as unknown as WorkspaceTurn;
}

function promptDocument(...blocks: ProseMirrorNode[]) {
  return promptSchema.node('doc', null, blocks);
}

function paragraph(...content: ProseMirrorNode[]) {
  return promptSchema.nodes.paragraph.create(null, content);
}

function text(value: string, marks: readonly Mark[] = []) {
  return promptSchema.text(value, marks);
}

function mark(name: string) {
  return promptSchema.marks[name]!.create();
}

function listItem(checked: boolean | null, value: string) {
  return promptSchema.nodes.list_item.create({ checked }, paragraph(text(value)));
}

test('latestAcpPlanProposal enforces plan mode, completed turns, resolution, and plan precedence', () => {
  const planItem = { id: 'plan-1', type: 'plan', text: '  inspect the repository  ' };
  const messageItem = { id: 'message-1', type: 'agentMessage', text: '  fallback answer  ' };
  const completed = workspaceTurn('turn-1', 'completed', [messageItem, planItem]);

  assert.equal(latestAcpPlanProposal([completed], { planMode: false }), undefined);
  assert.deepEqual(
    latestAcpPlanProposal([completed], { planMode: true }),
    { turnId: 'turn-1', itemId: 'plan-1', text: 'inspect the repository' },
  );
  assert.equal(
    latestAcpPlanProposal([completed], { planMode: true, resolvedTurnId: 'turn-1' }),
    undefined,
  );
  assert.equal(
    latestAcpPlanProposal([workspaceTurn('turn-1', 'completed', [messageItem], { planResolved: true })], { planMode: true }),
    undefined,
  );

  for (const status of ['inProgress', 'failed', 'interrupted']) {
    assert.equal(
      latestAcpPlanProposal([workspaceTurn('turn-' + status, status, [planItem])], { planMode: true }),
      undefined,
    );
  }
  assert.equal(latestAcpPlanProposal([], { planMode: true }), undefined);

  const fallback = workspaceTurn('turn-fallback', 'completed', [
    { id: 'empty-plan', type: 'plan', text: '   ' },
    messageItem,
  ], { planMode: true });
  assert.deepEqual(
    latestAcpPlanProposal([fallback], { planMode: true }),
    { turnId: 'turn-fallback', itemId: 'message-1', text: 'fallback answer' },
  );
  assert.equal(
    latestAcpPlanProposal([
      workspaceTurn('turn-ordinary', 'completed', [messageItem]),
    ], { planMode: true }),
    undefined,
    'ordinary completed turns must not become Plan proposals after the toggle',
  );

  const multiplePlans = workspaceTurn('turn-plans', 'completed', [
    { id: 'old-plan', type: 'plan', text: 'old plan' },
    { id: 'message-2', type: 'agentMessage', text: 'agent message' },
    { id: 'new-plan', type: 'plan', text: ' new plan ' },
  ]);
  assert.deepEqual(
    latestAcpPlanProposal([multiplePlans], { planMode: true }),
    { turnId: 'turn-plans', itemId: 'new-plan', text: 'new plan' },
  );
  assert.equal(
    latestAcpPlanProposal([
      workspaceTurn('turn-whitespace', 'completed', [
        { id: 'blank-message', type: 'agentMessage', text: '\n\t' },
      ]),
    ], { planMode: true }),
    undefined,
  );
});

const configSyncMockScript = String.raw`
const readline = require('node:readline');
const rl = readline.createInterface({ input: process.stdin });
function send(msg) { process.stdout.write(JSON.stringify(msg) + '\n'); }
function configOptions(mode, model) {
  return [
    {
      id: 'mode',
      name: 'Mode',
      category: 'mode',
      type: 'select',
      currentValue: mode,
      options: [{ value: 'default', name: 'Default' }, { value: 'plan', name: 'Plan' }],
    },
    ...(model === undefined ? [] : [{
      id: 'model',
      name: 'Model',
      category: 'model',
      type: 'select',
      currentValue: model,
      options: [{ value: 'm1', name: 'Model 1' }, { value: 'm2', name: 'Model 2' }],
    }]),
  ];
}
rl.on('line', line => {
  if (!line.trim()) return;
  const msg = JSON.parse(line);
  if (msg.method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        protocolVersion: 1,
        agentInfo: { name: 'Config Sync Mock', version: '1.0.0' },
        agentCapabilities: {},
        authMethods: [],
      },
    });
  } else if (msg.method === 'session/new') {
    send({
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        sessionId: 'config-sync-1',
        models: {
          currentModelId: 'm1',
          availableModels: [{ modelId: 'm1', name: 'Model 1' }, { modelId: 'm2', name: 'Model 2' }],
        },
        modes: {
          currentModeId: 'default',
          availableModes: [{ id: 'default', name: 'Default' }, { id: 'plan', name: 'Plan' }],
        },
        configOptions: configOptions('default', 'm1'),
      },
    });
  } else if (msg.method === 'session/prompt') {
    send({
      jsonrpc: '2.0',
      method: 'session/update',
      params: {
        sessionId: 'config-sync-1',
        update: { sessionUpdate: 'config_option_update', configOptions: configOptions('plan', 'm2') },
      },
    });
    send({
      jsonrpc: '2.0',
      method: 'session/update',
      params: {
        sessionId: 'config-sync-1',
        update: { sessionUpdate: 'config_option_update', configOptions: configOptions('default') },
      },
    });
    send({
      jsonrpc: '2.0',
      method: 'session/update',
      params: {
        sessionId: 'config-sync-1',
        update: { sessionUpdate: 'config_option_update', configOptions: configOptions('   ') },
      },
    });
    send({ jsonrpc: '2.0', id: msg.id, result: { stopReason: 'end_turn' } });
  }
});
`;

test('AcpService synchronizes config_option_update mode/model state and broadcasts meta from a real child process', async () => {
  const service = createAcpService({
    bin: process.execPath,
    args: ['-e', configSyncMockScript],
    defaultCwd: '/tmp',
  });
  const metas: Extract<AcpStreamPayload, { type: 'meta' }>[] = [];
  let resolveUpdates!: () => void;
  let rejectUpdates!: (error: Error) => void;
  const updates = new Promise<void>((resolve, reject) => {
    resolveUpdates = resolve;
    rejectUpdates = reject;
  });
  const updateTimeout = setTimeout(() => rejectUpdates(new Error('Timed out waiting for config_option_update meta broadcasts.')), 5_000);
  try {
    const session = await service.createSession({ cwd: '/tmp' });
    const unsubscribe = service.subscribe(session.sessionId, payload => {
      if (payload.type === 'meta') {
        metas.push(payload);
        return;
      }
      if (payload.type === 'event' && payload.event.kind === 'turn_complete') {
        resolveUpdates();
      }
    });
    await service.sendPrompt(session.sessionId, 'trigger config updates');
    await updates;
    unsubscribe();

    const state = service.getSession(session.sessionId);
    assert.ok(state);
    assert.equal(state.currentModeId, 'default');
    assert.equal(state.planMode, false);
    assert.equal(state.currentModelId, 'm2');
    assert.equal(state.configOptions.find(option => option.id === 'mode')?.currentValue, '   ');
    assert.equal(state.configOptions.find(option => option.id === 'model')?.currentValue, 'm2');

    const planned = metas.find(meta => meta.currentModeId === 'plan' && meta.currentModelId === 'm2');
    assert.ok(planned);
    assert.equal(planned.planMode, true);
    assert.equal(planned.configOptions.find(option => option.id === 'mode')?.currentValue, 'plan');
    assert.equal(planned.configOptions.find(option => option.id === 'model')?.currentValue, 'm2');

    const returned = metas.find(meta => meta.currentModeId === 'default' && meta.currentModelId === 'm2');
    assert.ok(returned);
    assert.equal(returned.planMode, false);
  } finally {
    clearTimeout(updateTimeout);
    await service.close();
  }
});

test('serializeAcpPrompt preserves ProseMirror markdown blocks, marks, task lists, and in-memory round trips', () => {
  const source = 'first line\nsecond line';
  const parsed = promptContent(source);
  parsed.check();
  assert.equal(serializeAcpPrompt(parsed), source);
  assert.ok(promptSchema.nodeFromJSON(parsed.toJSON()).eq(parsed));

  assert.equal(
    serializeAcpPrompt(promptDocument(promptSchema.nodes.heading.create({ level: 3 }, text('Heading')))),
    '### Heading',
  );
  assert.equal(
    serializeAcpPrompt(promptDocument(paragraph(
      text('bold', [mark('strong')]),
      text(' and '),
      text('italic', [mark('em')]),
      text(' and '),
      text('struck', [mark('strike')]),
      text(' and '),
      text('inline', [mark('code')]),
    ))),
    '**bold** and *italic* and ~~struck~~ and `inline`',
  );
  assert.equal(
    serializeAcpPrompt(promptDocument(promptSchema.nodes.code_block.create(null, text('const value = 1;')))),
    '```\nconst value = 1;\n```',
  );
  assert.equal(
    serializeAcpPrompt(promptDocument(promptSchema.nodes.blockquote.create(null, paragraph(text('quoted\nsecond line'))))),
    '> quoted\n> second line',
  );

  const ordered = promptSchema.nodes.ordered_list.create({ order: 3 }, [
    listItem(null, 'first'),
    listItem(true, 'done'),
  ]);
  assert.equal(serializeAcpPrompt(promptDocument(ordered)), '3. first\n4. [x] done');

  const bullet = promptSchema.nodes.bullet_list.create(null, [
    listItem(false, 'todo'),
    listItem(true, 'done'),
  ]);
  assert.equal(serializeAcpPrompt(promptDocument(bullet)), '- [ ] todo\n- [x] done');
});

test('serializeAcpPrompt renders response quotes and reference, skill, and plugin chips in order', () => {
  const quote = promptSchema.nodes.responseQuote.create({
    text: 'line1\nline2',
    messageId: 'message-1',
    start: 2,
    end: 12,
    comment: '',
  });
  assert.equal(serializeAcpPrompt(promptDocument(quote)), '> line1\n> line2');

  const commentedQuote = promptSchema.nodes.responseQuote.create({
    text: 'line1\nline2',
    messageId: 'message-1',
    start: 2,
    end: 12,
    comment: 'my comment',
  });
  assert.equal(serializeAcpPrompt(promptDocument(commentedQuote)), '> line1\n> line2\n\nmy comment');

  const file = promptSchema.nodes.referenceMention.create({
    kind: 'file',
    label: 'a.ts',
    path: '/repo/a.ts',
    hostId: null,
  });
  const directory = promptSchema.nodes.referenceMention.create({
    kind: 'directory',
    label: 'dir',
    path: '/repo/dir/',
    hostId: null,
  });
  const chat = promptSchema.nodes.referenceMention.create({
    kind: 'thread',
    label: 'Earlier chat',
    path: 'thread://abc',
    hostId: null,
  });
  const acpSkill = promptSchema.nodes.skillMention.create({
    name: 'dev-workflow',
    path: 'acp-skill://dev-workflow',
  });
  const regularSkill = { name: 'review', path: '/project/skills/review/SKILL.md' };
  const skill = promptSchema.nodes.skillMention.create(regularSkill);
  const plugin = promptSchema.nodes.pluginMention.create({
    plugin: 'documents@openai-primary-runtime',
    label: 'Docs',
  });
  const mixed = promptDocument(paragraph(
    text('before '),
    file,
    text(' '),
    directory,
    text(' '),
    chat,
    text(' '),
    acpSkill,
    text(' '),
    skill,
    text(' '),
    plugin,
    text(' after'),
  ));
  assert.equal(
    serializeAcpPrompt(mixed),
    'before @/repo/a.ts @/repo/dir/ Earlier chat (thread://abc) /dev-workflow ' +
      skillMentionMarkup(regularSkill) + ' ' +
      pluginMentionMarkup({ plugin: 'documents@openai-primary-runtime', label: 'Docs' }) +
      ' after',
  );
});

const remoteCommands = [
  { name: 'PLAN', description: 'Remote plan command' },
  { name: 'chat', description: 'Remote chat command' },
  { name: 'compact', description: 'Compact context' },
  { name: 'dev-workflow', description: 'Developer workflow skill' },
  { name: 'status', description: 'Remote status command' },
  { name: 'zeta', description: 'Zeta skill' },
];

test('buildAcpSlashItems always exposes ordered local commands and merges remote commands without duplicates', () => {
  const options = {
    commands: remoteCommands,
    builtinSlashNames: new Set(['compact']),
    query: ' ',
    planMode: false,
    running: false,
    hasModelChoices: true,
    hasStatusInfo: true,
  };
  const items = buildAcpSlashItems(options);
  const local = items.filter(item => item.source === 'local');
  assert.deepEqual(local.map(item => item.id), [
    'local:plan',
    'local:chat',
    'local:model',
    'local:permissions',
    'local:status',
  ]);
  assert.deepEqual(local.map(item => ({
    id: item.id,
    title: item.title,
    description: item.description,
    group: item.group,
    source: item.source,
    localAction: item.localAction,
    disabled: item.disabled,
  })), [
    {
      id: 'local:plan',
      title: 'plan',
      description: 'Plan before making changes',
      group: 'Built-in',
      source: 'local',
      localAction: 'plan',
      disabled: false,
    },
    {
      id: 'local:chat',
      title: 'chat',
      description: 'Return to the default conversation mode',
      group: 'Built-in',
      source: 'local',
      localAction: 'chat',
      disabled: true,
    },
    {
      id: 'local:model',
      title: 'model',
      description: 'Choose a model and thinking level',
      group: 'Built-in',
      source: 'local',
      localAction: 'model',
      disabled: false,
    },
    {
      id: 'local:permissions',
      title: 'permissions',
      description: 'Change approval and access settings',
      group: 'Built-in',
      source: 'local',
      localAction: 'permissions',
      disabled: false,
    },
    {
      id: 'local:status',
      title: 'status',
      description: 'Show session ID, model, mode, and context usage',
      group: 'Built-in',
      source: 'local',
      localAction: 'status',
      disabled: false,
    },
  ]);

  assert.equal(items.filter(item => item.title.toLowerCase() === 'plan').length, 1);
  assert.equal(items.find(item => item.title === 'compact')?.group, 'Commands');
  assert.equal(items.find(item => item.title === 'compact')?.source, 'remote');
  assert.equal(items.find(item => item.title === 'dev-workflow')?.group, 'Skills');
  assert.equal(items.find(item => item.title === 'zeta')?.group, 'Skills');
  assert.ok(items.findIndex(item => item.group === 'Built-in') < items.findIndex(item => item.group === 'Commands'));
  assert.ok(items.findIndex(item => item.group === 'Commands') < items.findIndex(item => item.group === 'Skills'));

  const planned = buildAcpSlashItems({ ...options, planMode: true, query: ' TURN OFF ' });
  assert.deepEqual(planned.map(item => item.title), ['plan']);
  const plannedAll = buildAcpSlashItems({ ...options, planMode: true, query: '' });
  assert.equal(plannedAll.find(item => item.id === 'local:plan')?.description, 'Turn off plan mode');
  assert.equal(plannedAll.find(item => item.id === 'local:chat')?.disabled, false);
  const developer = buildAcpSlashItems({ ...options, query: ' DEV ' });
  assert.deepEqual(developer.map(item => item.title), ['dev-workflow']);

  const unavailable = buildAcpSlashItems({
    ...options,
    running: true,
    hasModelChoices: false,
    hasStatusInfo: false,
  });
  assert.equal(unavailable.find(item => item.id === 'local:plan')?.disabled, true);
  assert.equal(unavailable.find(item => item.id === 'local:chat')?.disabled, true);
  assert.equal(unavailable.find(item => item.id === 'local:model')?.disabled, true);
  assert.equal(unavailable.find(item => item.id === 'local:permissions')?.disabled, false);
  assert.equal(unavailable.find(item => item.id === 'local:status')?.disabled, true);
});

test('buildAcpSkillItems filters builtin slash names and local reserved commands and sorts matching skills', () => {
  const items = buildAcpSkillItems({
    commands: [
      { name: 'plan', description: 'reserved' },
      { name: 'Permissions', description: 'reserved case-insensitive' },
      { name: 'compact', description: 'builtin slash' },
      { name: 'zeta', description: 'Zeta skill' },
      { name: 'alpha', description: 'Alpha skill' },
      { name: 'dev-workflow', description: 'Developer workflow' },
    ],
    builtinSlashNames: new Set(['compact']),
    query: '',
  });
  assert.deepEqual(items.map(item => item.title), ['alpha', 'dev-workflow', 'zeta']);
  assert.ok(items.every(item => item.group === 'Skills' && item.source === 'remote'));
  assert.deepEqual(
    buildAcpSkillItems({
      commands: [
        { name: 'alpha', description: 'Alpha skill' },
        { name: 'dev-workflow', description: 'Developer workflow' },
      ],
      builtinSlashNames: new Set(),
      query: ' workflow ',
    }).map(item => item.title),
    ['dev-workflow'],
  );
});

test('applyAcpSuggestionTransaction inserts slash skills, commands, plain mentions, atoms, and local actions accurately', () => {
  // Remote slash skill: must replace /dev with "/dev-workflow " instead of an empty slice.
  const skillState = EditorState.create({ doc: promptContent('/dev'), schema: promptSchema });
  const skillTr = applyAcpSuggestionTransaction(
    skillState.tr,
    { source: 'slash', from: 1, to: 5 },
    'dev-workflow',
    { disabled: false },
  );
  assert.equal(serializeAcpPrompt(skillTr.doc), '/dev-workflow ');
  assert.equal(skillTr.selection.from, 1 + '/dev-workflow '.length);

  // Remote slash command with trailing text preserved.
  const cmdState = EditorState.create({
    doc: promptContent('/com keep tail'),
    schema: promptSchema,
    selection: TextSelection.create(promptContent('/com keep tail'), 5),
  });
  const cmdTr = applyAcpSuggestionTransaction(
    cmdState.tr,
    { source: 'slash', from: 1, to: 5 },
    'compact',
  );
  assert.equal(serializeAcpPrompt(cmdTr.doc), '/compact  keep tail');
  assert.equal(cmdTr.selection.from, 1 + '/compact '.length);

  // Slash skill on the second paragraph leaves paragraph 1 untouched.
  const multilineDoc = promptContent('first line\n/us');
  const line2Start = multilineDoc.firstChild!.nodeSize + 1;
  const multiState = EditorState.create({
    doc: multilineDoc,
    schema: promptSchema,
    selection: TextSelection.create(multilineDoc, line2Start + 3),
  });
  const multiTr = applyAcpSuggestionTransaction(
    multiState.tr,
    { source: 'slash', from: line2Start, to: line2Start + 3 },
    'using-mneme',
  );
  assert.equal(serializeAcpPrompt(multiTr.doc), 'first line\n/using-mneme ');

  // Plain mention (@web) also uses the plain text branch.
  const webState = EditorState.create({ doc: promptContent('check @we'), schema: promptSchema });
  const webTr = applyAcpSuggestionTransaction(
    webState.tr,
    { source: 'mention', from: 7, to: 10 },
    'web',
    { plain: '@web ' },
  );
  assert.equal(serializeAcpPrompt(webTr.doc), 'check @web ');

  // Dollar skill mention inserts a skillMention atom node that serializes to /<name>.
  const dollarState = EditorState.create({ doc: promptContent('run $dev'), schema: promptSchema });
  const dollarTr = applyAcpSuggestionTransaction(
    dollarState.tr,
    { source: 'dollar', from: 5, to: 9 },
    'dev-workflow',
    { skill: { name: 'dev-workflow', path: 'acp-skill://dev-workflow' } },
  );
  assert.equal(serializeAcpPrompt(dollarTr.doc), 'run /dev-workflow ');

  // Workspace file reference mention inserts a referenceMention atom node.
  const fileState = EditorState.create({ doc: promptContent('read @pkg'), schema: promptSchema });
  const fileTr = applyAcpSuggestionTransaction(
    fileState.tr,
    { source: 'mention', from: 6, to: 10 },
    'package.json',
    { reference: { kind: 'file', label: 'package.json', path: '/workspace/package.json', hostId: 'local' } },
  );
  assert.equal(serializeAcpPrompt(fileTr.doc), 'read @/workspace/package.json ');

  // Local built-in action removes the typed trigger without inserting slash text.
  const localState = EditorState.create({ doc: promptContent('/pl'), schema: promptSchema });
  const localTr = applyAcpSuggestionTransaction(
    localState.tr,
    { source: 'slash', from: 1, to: 4 },
    'plan',
    { localAction: 'plan' },
  );
  assert.equal(serializeAcpPrompt(localTr.doc), '');
});

test('ACP suggestion index helpers skip disabled built-in commands and wrap cleanly', () => {
  const slashItems = buildAcpSlashItems({
    commands: [
      { name: 'compact', description: 'Compact context' },
      { name: 'code-review', description: 'Review skill' },
    ],
    builtinSlashNames: new Set(['compact']),
    query: '',
    planMode: false,
    running: true,
  });
  // While running, local:plan (0), local:chat (1), local:model (2) are disabled; local:permissions (3) is the first enabled item.
  assert.deepEqual(
    slashItems.slice(0, 4).map(item => [item.id, item.disabled]),
    [
      ['local:plan', true],
      ['local:chat', true],
      ['local:model', true],
      ['local:permissions', false],
    ],
  );
  assert.equal(firstEnabledSuggestionIndex(slashItems), 3);
  assert.equal(resolveEnabledSuggestionIndex(slashItems, 0), 3);
  assert.equal(resolveEnabledSuggestionIndex(slashItems, 4), 4);
  assert.equal(stepEnabledSuggestionIndex(slashItems, 3, -1), slashItems.length - 1);
  assert.equal(stepEnabledSuggestionIndex(slashItems, slashItems.length - 1, 1), 3);

  const chatQueryItems = buildAcpSlashItems({
    commands: [
      { name: 'chat-export', description: 'Export transcript' },
      { name: 'chat-summary', description: 'Summarize transcript' },
    ],
    builtinSlashNames: new Set(),
    query: 'chat',
    planMode: false,
    running: false,
  });
  // Outside plan mode, local:chat is disabled at index 0; skills start at index 1.
  assert.equal(chatQueryItems[0]?.id, 'local:chat');
  assert.equal(chatQueryItems[0]?.disabled, true);
  assert.equal(firstEnabledSuggestionIndex(chatQueryItems), 1);
  assert.equal(resolveEnabledSuggestionIndex(chatQueryItems, 0), 1);
  assert.equal(stepEnabledSuggestionIndex(chatQueryItems, 1, 1), 2);
  assert.equal(stepEnabledSuggestionIndex(chatQueryItems, 2, 1), 1);
  assert.equal(stepEnabledSuggestionIndex(chatQueryItems, 1, -1), 2);

  assert.equal(firstEnabledSuggestionIndex([{ disabled: true }, { disabled: true }]), -1);
  assert.equal(resolveEnabledSuggestionIndex([{ disabled: true }], 0), -1);
  assert.equal(stepEnabledSuggestionIndex([{ disabled: true }, { disabled: true }], 0, 1), -1);
  assert.equal(stepEnabledSuggestionIndex([], 0, 1), -1);
});

test('resolveAcpPastedText uses the 5000-character boundary and UTF-8 byte limit', () => {
  assert.deepEqual(resolveAcpPastedText('x'.repeat(4_999)), { action: 'inline' });

  const exact = 'x'.repeat(5_000);
  const collapsed = resolveAcpPastedText(exact);
  assert.equal(collapsed.action, 'collapse');
  if (collapsed.action === 'collapse') {
    assert.deepEqual(collapsed.attachment, {
      kind: 'text',
      name: 'Pasted text.txt',
      mimeType: 'text/plain',
      data: exact,
    });
    assert.deepEqual(collapsed.pastedText, {
      characterCount: 5_000,
      preview: exact.slice(0, 500),
    });
  }

  assert.equal(resolveAcpPastedText(exact, 5_000).action, 'collapse');
  const overLimit = resolveAcpPastedText(exact, 4_999);
  assert.equal(overLimit.action, 'error');
  if (overLimit.action === 'error') assert.ok(overLimit.message.length > 0);

  const unicode = '界'.repeat(5_000);
  const unicodeOverLimit = resolveAcpPastedText(unicode, 10_000);
  assert.equal(unicodeOverLimit.action, 'error');
  if (unicodeOverLimit.action === 'error') assert.ok(unicodeOverLimit.message.length > 0);
});

test('resolveAcpEnterAction matches Codex composer Enter, Ctrl/Cmd+Enter, multiline, expanded, and reverse follow-up rules', () => {
  const base = {
    metaKey: false,
    ctrlKey: false,
    repeat: false,
    expanded: false,
    enterBehavior: 'enter',
    hasNewline: false,
    running: false,
    canFollowUp: false,
    followUpMode: 'queue' as const,
  };

  // Default enter mode while idle: Enter submits, Ctrl/Cmd+Enter passes through.
  assert.deepEqual(resolveAcpEnterAction(base), { kind: 'submit' });
  assert.deepEqual(resolveAcpEnterAction({ ...base, ctrlKey: true }), { kind: 'passthrough' });
  assert.deepEqual(resolveAcpEnterAction({ ...base, metaKey: true }), { kind: 'passthrough' });

  // Default enter mode while running with follow-up support: Ctrl/Cmd+Enter reverses queue <-> steer.
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, running: true, canFollowUp: true, followUpMode: 'queue' }),
    { kind: 'submit' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, ctrlKey: true, running: true, canFollowUp: true, followUpMode: 'queue' }),
    { kind: 'submit', mode: 'steer' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, metaKey: true, running: true, canFollowUp: true, followUpMode: 'queue' }),
    { kind: 'submit', mode: 'steer' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, ctrlKey: true, running: true, canFollowUp: true, followUpMode: 'steer' }),
    { kind: 'submit', mode: 'queue' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, metaKey: true, running: true, canFollowUp: true, followUpMode: 'steer' }),
    { kind: 'submit', mode: 'queue' },
  );

  // Running without follow-up capability: Ctrl/Cmd+Enter must not trigger reverse follow-up.
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, ctrlKey: true, running: true, canFollowUp: false }),
    { kind: 'passthrough' },
  );

  // Key repeat consumes without re-submitting.
  assert.deepEqual(resolveAcpEnterAction({ ...base, repeat: true }), { kind: 'consume' });
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, ctrlKey: true, repeat: true, running: true, canFollowUp: true }),
    { kind: 'consume' },
  );

  // Expanded composer forces cmdAlways regardless of preference.
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, expanded: true, running: true, canFollowUp: true }),
    { kind: 'passthrough' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, expanded: true, ctrlKey: true, running: true, canFollowUp: true, followUpMode: 'queue' }),
    { kind: 'submit' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, expanded: true, metaKey: true }),
    { kind: 'submit' },
  );

  // cmdAlways requires Ctrl/Cmd+Enter for normal submit (no reverse follow-up).
  assert.deepEqual(resolveAcpEnterAction({ ...base, enterBehavior: 'cmdAlways' }), { kind: 'passthrough' });
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, enterBehavior: 'cmdAlways', ctrlKey: true, running: true, canFollowUp: true, followUpMode: 'queue' }),
    { kind: 'submit' },
  );

  // cmdIfMultiline uses Enter on single-line drafts and Ctrl/Cmd+Enter on multiline drafts.
  const singleLineDoc = promptContent('single line');
  const multiLineDoc = promptContent('line 1\nline 2');
  const singleLineHasNewline = singleLineDoc.textBetween(0, singleLineDoc.content.size, '\n').includes('\n');
  const multiLineHasNewline = multiLineDoc.textBetween(0, multiLineDoc.content.size, '\n').includes('\n');
  assert.equal(singleLineHasNewline, false);
  assert.equal(multiLineHasNewline, true);

  assert.deepEqual(
    resolveAcpEnterAction({ ...base, enterBehavior: 'cmdIfMultiline', hasNewline: singleLineHasNewline }),
    { kind: 'submit' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({
      ...base,
      enterBehavior: 'cmdIfMultiline',
      hasNewline: singleLineHasNewline,
      ctrlKey: true,
      running: true,
      canFollowUp: true,
      followUpMode: 'steer',
    }),
    { kind: 'submit', mode: 'queue' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({ ...base, enterBehavior: 'cmdIfMultiline', hasNewline: multiLineHasNewline }),
    { kind: 'passthrough' },
  );
  assert.deepEqual(
    resolveAcpEnterAction({
      ...base,
      enterBehavior: 'cmdIfMultiline',
      hasNewline: multiLineHasNewline,
      ctrlKey: true,
      running: true,
      canFollowUp: true,
      followUpMode: 'steer',
    }),
    { kind: 'submit' },
  );
});

async function sourceFiles(root: string): Promise<string[]> {
  const entries = await readdir(root, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async entry => {
    const path = join(root, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(?:css|js|jsx|mjs|ts|tsx)$/.test(entry.name) ? [path] : [];
  }));
  return nested.flat();
}

test('ACP composer source keeps Codex footer order, layout hooks, and harness-neutral web source', async () => {
  const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
  const webSourceRoot = join(repoRoot, 'packages/web-ui/src');
  const composerPath = join(webSourceRoot, 'features/acp/acp-composer.tsx');
  const composer = await readFile(composerPath, 'utf8');
  const footerStart = composer.indexOf('yard-source-composer-footer');
  const modelTrigger = composer.indexOf('yard-source-model-trigger-group', footerStart);
  const planButton = composer.indexOf('yard-source-plan-mode', footerStart);
  const expandButton = composer.indexOf('yard-source-composer-expand', footerStart);
  assert.ok(footerStart >= 0);
  assert.ok(modelTrigger >= 0 && planButton >= 0 && expandButton >= 0);
  assert.ok(modelTrigger < planButton);
  assert.ok(planButton < expandButton);
  assert.match(composer, /data-codex-composer-root/);
  assert.match(composer, /data-composer-expanded/);
  assert.match(composer, /data-rich-text-layout/);
  assert.match(composer, /composerEnterBehavior/);
  assert.match(composer, /resolveAcpEnterAction/);

  const files = await sourceFiles(webSourceRoot);
  const source = await Promise.all(files.map(async path => ({ path, text: await readFile(path, 'utf8') })));
  const privateLiteral = /antigravity|ask_question|manage_task|ArtifactMetadata|conversation:\/\//i;
  assert.deepEqual(
    source.filter(({ text }) => privateLiteral.test(text)),
    [],
    'web-ui source must remain harness-neutral',
  );
});
