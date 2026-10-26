import { createElement, useSyncExternalStore } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { flushSync } from 'react-dom';

export type ControlId = 'send' | 'stop' | 'send-icon' | 'stop-icon' | 'stop-shortcut' | 'stop-spinner'
  | 'composer-hint' | 'send-status' | 'stop-pending' | 'stop-pending-message' | 'check-stop'
  | 'submission-pending' | 'submission-pending-message' | 'check-submission' | 'new-thread'
  | 'thread-title' | 'thread-cwd' | 'context' | 'context-name' | 'welcome-project' | 'model-name'
  | 'model-trigger' | 'permission-label' | 'session-permissions' | 'session-config-error'
  | 'session-error-text' | 'session-retry' | 'turn-state'
  | 'queue-panel' | 'queue-heading' | 'queue-count' | 'queue-hint' | 'queue-paused' | 'resume-queue'
  | 'queue-error' | 'queue-retry' | 'queue-more' | 'queue-reorder-status'
  | 'queue-edit-status' | 'queue-edit-message' | 'undo-queue-edit' | 'check-queue-edit';

export type ControlView = HTMLAttributes<HTMLElement> & {
  text?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
};
export type ControlsSnapshot = Partial<Record<ControlId, ControlView>>;
let snapshot: ControlsSnapshot = {};
const listeners = new Set<() => void>();
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };
const getSnapshot = () => snapshot;

export function renderControls(next: ControlsSnapshot) {
  const ids = Object.keys(next) as ControlId[];
  const same = ids.every(id => {
    const before = snapshot[id], after = next[id];
    return before && after && (Object.keys(after) as (keyof ControlView)[]).every(key => Object.is(before[key], after[key]));
  });
  if (same) return;
  snapshot = { ...snapshot };
  for (const id of ids) snapshot[id] = { ...snapshot[id], ...next[id] };
  // Scroll compensation and focus decisions in the protocol controller require
  // the committed dimensions before they run, as with the previous renderer.
  flushSync(() => { for (const notify of listeners) notify(); });
}

export function Control({ as = 'span', id, children, ...initial }: ControlView & {
  as?: 'button' | 'span' | 'h1' | 'p' | 'div' | 'kbd' | 'section'; id: ControlId; children?: ReactNode;
}) {
  const current = useSyncExternalStore(subscribe, () => getSnapshot()[id], () => getSnapshot()[id]);
  const { text, ...props } = { ...initial, ...current };
  return createElement(as, { ...props, id }, text ?? children);
}

let prompt = '';
const promptListeners = new Set<() => void>();
const subscribePrompt = (notify: () => void) => { promptListeners.add(notify); return () => { promptListeners.delete(notify); }; };
const getPrompt = () => prompt;

export function syncPrompt(value: string) {
  if (prompt === value) return;
  prompt = value;
  flushSync(() => { for (const notify of promptListeners) notify(); });
}

export function Prompt() {
  const value = useSyncExternalStore(subscribePrompt, getPrompt, getPrompt);
  return <textarea id="prompt" rows={1} value={value}
    placeholder="描述一个任务，或补充当前对话的要求…" maxLength={64000} enterKeyHint="enter"
    onChange={event => syncPrompt(event.currentTarget.value)} />;
}
