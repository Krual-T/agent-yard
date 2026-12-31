import type { AcpCommandInfo, AcpFollowUpMode, AcpPromptAttachment } from '@agent-yard/agent-core';
import { closeHistory } from 'prosemirror-history';
import { Fragment, Slice } from 'prosemirror-model';
import { TextSelection, type Transaction } from 'prosemirror-state';
import { pastedTextThreshold, type PastedText } from '../composer/composer-input.ts';
import type { ComposerReference } from '../composer/composer-references.ts';
import { promptSchema, referenceNode, skillMentionNode } from '../composer/prompt-editor.ts';

export type AcpLocalCommandId = 'plan' | 'chat' | 'model' | 'permissions' | 'status';

export interface AcpComposerCommandItem {
  id: string;
  title: string;
  description?: string | null;
  group: 'Built-in' | 'Commands' | 'Skills';
  source: 'local' | 'remote';
  localAction?: AcpLocalCommandId;
  disabled?: boolean;
}

export interface BuildAcpSlashItemsOptions {
  commands: readonly AcpCommandInfo[];
  builtinSlashNames: ReadonlySet<string>;
  query: string;
  planMode: boolean;
  running: boolean;
  hasModelChoices?: boolean;
  hasStatusInfo?: boolean;
}

const localCommandNames = new Set<AcpLocalCommandId>(['plan', 'chat', 'model', 'permissions', 'status']);
const localOrder: readonly AcpLocalCommandId[] = ['plan', 'chat', 'model', 'permissions', 'status'];

function normalized(value: string) {
  return value.trim().toLocaleLowerCase();
}

function matches(item: Pick<AcpComposerCommandItem, 'title' | 'description'>, query: string) {
  const needle = normalized(query);
  return !needle || item.title.toLocaleLowerCase().includes(needle)
    || (item.description?.toLocaleLowerCase().includes(needle) ?? false);
}

function sortItems(items: AcpComposerCommandItem[]) {
  const groupOrder: Record<AcpComposerCommandItem['group'], number> = { 'Built-in': 0, Commands: 1, Skills: 2 };
  items.sort((a, b) => groupOrder[a.group] - groupOrder[b.group]
    || (a.group === 'Built-in'
      ? localOrder.indexOf(a.localAction!) - localOrder.indexOf(b.localAction!)
      : a.title.localeCompare(b.title)));
  return items;
}

export function buildAcpSlashItems(options: BuildAcpSlashItemsOptions): AcpComposerCommandItem[] {
  const local: AcpComposerCommandItem[] = [
    {
      id: 'local:plan',
      title: 'plan',
      description: options.planMode ? 'Turn off plan mode' : 'Plan before making changes',
      group: 'Built-in',
      source: 'local',
      localAction: 'plan',
      disabled: options.running,
    },
    {
      id: 'local:chat',
      title: 'chat',
      description: 'Return to the default conversation mode',
      group: 'Built-in',
      source: 'local',
      localAction: 'chat',
      disabled: options.running || !options.planMode,
    },
    {
      id: 'local:model',
      title: 'model',
      description: 'Choose a model and thinking level',
      group: 'Built-in',
      source: 'local',
      localAction: 'model',
      disabled: options.running || options.hasModelChoices === false,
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
      disabled: options.hasStatusInfo === false,
    },
  ];
  const seen = new Set<string>(localCommandNames);
  const remote = options.commands.flatMap(command => {
    const name = command.name.trim();
    if (!name || seen.has(normalized(name))) return [];
    seen.add(normalized(name));
    const item: AcpComposerCommandItem = {
      id: name,
      title: name,
      description: command.description,
      group: options.builtinSlashNames.has(name) ? 'Commands' : 'Skills',
      source: 'remote',
    };
    return matches(item, options.query) ? [item] : [];
  });
  return sortItems([...local.filter(item => matches(item, options.query)), ...remote]);
}

export function buildAcpSkillItems(options: {
  commands: readonly AcpCommandInfo[];
  builtinSlashNames: ReadonlySet<string>;
  query: string;
}): AcpComposerCommandItem[] {
  const seen = new Set<string>();
  return options.commands.flatMap(command => {
    const name = command.name.trim();
    const key = normalized(name);
    if (!name || localCommandNames.has(key as AcpLocalCommandId) || options.builtinSlashNames.has(name) || seen.has(key)) return [];
    seen.add(key);
    const item: AcpComposerCommandItem = {
      id: name,
      title: name,
      description: command.description,
      group: 'Skills',
      source: 'remote',
    };
    return matches(item, options.query) ? [item] : [];
  }).sort((a, b) => a.title.localeCompare(b.title));
}

export function firstEnabledSuggestionIndex(items: readonly { disabled?: boolean }[]): number {
  const index = items.findIndex(item => !item.disabled);
  return index >= 0 ? index : -1;
}

export function resolveEnabledSuggestionIndex(
  items: readonly { disabled?: boolean }[],
  currentIndex: number,
): number {
  if (currentIndex >= 0 && currentIndex < items.length && !items[currentIndex]?.disabled) {
    return currentIndex;
  }
  return firstEnabledSuggestionIndex(items);
}

export function stepEnabledSuggestionIndex(
  items: readonly { disabled?: boolean }[],
  currentIndex: number,
  delta: 1 | -1,
): number {
  if (!items.length) return -1;
  const start = currentIndex >= 0 && currentIndex < items.length
    ? currentIndex
    : (delta > 0 ? -1 : 0);
  for (let step = 1; step <= items.length; step++) {
    const candidate = (start + delta * step + items.length) % items.length;
    if (!items[candidate]?.disabled) return candidate;
  }
  return -1;
}

export interface AcpSuggestionReplacementAction {
  localAction?: AcpLocalCommandId;
  disabled?: boolean;
  reference?: ComposerReference;
  skill?: { name: string; path: string };
  plain?: string;
}

export function applyAcpSuggestionTransaction(
  transaction: Transaction,
  trigger: { source: 'slash' | 'dollar' | 'mention'; from: number; to: number },
  itemTitle: string,
  action?: AcpSuggestionReplacementAction,
): Transaction {
  const next = closeHistory(transaction)
    .delete(trigger.from, trigger.to);
  next.setSelection(TextSelection.create(next.doc, trigger.from));
  if (action?.localAction) return next;
  if (action?.reference) {
    return next.replaceSelection(
      new Slice(Fragment.fromArray([referenceNode(action.reference, 'local'), promptSchema.text(' ')]), 0, 0),
    );
  }
  if (action?.skill) {
    return next.replaceSelection(
      new Slice(Fragment.fromArray([skillMentionNode(action.skill), promptSchema.text(' ')]), 0, 0),
    );
  }
  const text = action?.plain ?? (trigger.source === 'dollar' ? '$' + itemTitle + ' ' : '/' + itemTitle + ' ');
  return next.replaceSelection(new Slice(Fragment.from(promptSchema.text(text)), 0, 0));
}

export function resolveAcpPastedText(
  text: string,
  maxBytes = 512 * 1024,
): { action: 'inline' } | { action: 'collapse'; attachment: AcpPromptAttachment; pastedText: PastedText } | { action: 'error'; message: string } {
  if (text.length < pastedTextThreshold) return { action: 'inline' };
  const bytes = new TextEncoder().encode(text).byteLength;
  if (bytes > maxBytes) {
    return { action: 'error', message: `Pasted text is too large (${bytes} bytes; limit is ${maxBytes} bytes).` };
  }
  return {
    action: 'collapse',
    attachment: { kind: 'text', name: 'Pasted text.txt', mimeType: 'text/plain', data: text },
    pastedText: { characterCount: text.length, preview: text.slice(0, 500) },
  };
}

export type AcpEnterAction =
  | { kind: 'passthrough' }
  | { kind: 'consume' }
  | { kind: 'submit'; mode?: AcpFollowUpMode };

export function resolveAcpEnterAction(options: {
  metaKey: boolean;
  ctrlKey: boolean;
  repeat?: boolean;
  expanded: boolean;
  enterBehavior: string;
  hasNewline: boolean;
  running: boolean;
  canFollowUp: boolean;
  followUpMode: AcpFollowUpMode;
}): AcpEnterAction {
  const mode = options.expanded ? 'cmdAlways' : options.enterBehavior;
  const commandToSend = mode === 'cmdAlways' || (mode === 'cmdIfMultiline' && options.hasNewline);
  const hasCommandModifier = options.metaKey || options.ctrlKey;
  if (commandToSend && !hasCommandModifier) return { kind: 'passthrough' };
  const reverseFollowUp = hasCommandModifier && !commandToSend;
  if (reverseFollowUp && (!options.running || !options.canFollowUp)) return { kind: 'passthrough' };
  if (options.repeat) return { kind: 'consume' };
  return reverseFollowUp
    ? { kind: 'submit', mode: options.followUpMode === 'queue' ? 'steer' : 'queue' }
    : { kind: 'submit' };
}
