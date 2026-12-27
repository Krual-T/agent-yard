import {
  getAcpDialect,
  type AcpCommandInfo,
  type AcpConfigOption,
  type AcpContextUsage,
  type AcpFileSearchItem,
  type AcpFollowUpMode,
  type AcpModelOption,
  type AcpPermissionPolicy,
  type AcpPromptAttachment,
} from '@agent-yard/agent-core';
import {
  AtSign,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  Folder,
  ImagePlus,
  Maximize2,
  Minimize2,
  Play,
  RefreshCw,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type Ref,
} from 'react';
import { Fragment, Slice, type Node as ProseMirrorNode } from 'prosemirror-model';
import { closeHistory } from 'prosemirror-history';
import { Selection } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import type { ResponseQuote } from '../conversation/response-selection.tsx';
import type { ChatComposerHandle } from '../conversation/chat-engine.ts';
import type { ComposerReference } from '../composer/composer-references.ts';
import { ProjectRail, type ProjectPicker } from '../composer/composer.tsx';
import {
  EffortSlider,
  PermissionMenuList,
  PermissionOptionIcon,
  SendActionButton,
  SlashCommandPopover,
  ToolbarPopoverMenu,
  powerLabels,
  type PermissionOptionItem,
  type SlashSuggestionItem,
} from '../composer/composer-primitives.tsx';
import { composerTrigger, type ComposerTrigger } from '../composer/composer-trigger.ts';
import { appendDictatedText, DictationButton } from '../composer/dictation.tsx';
import { FullAccessBanner } from '../composer/composer-options.tsx';
import { PastedTextCard } from '../composer/composer-attachments.tsx';
import { QuoteSummary } from '../composer/quote-summary.tsx';
import { pastedTextRestoreLimit, pastedTextThreshold, type PastedText } from '../composer/composer-input.ts';
import { composerReferenceMime, readDroppedComposerReference } from '../composer/composer-context.tsx';
import {
  mountPromptEditor,
  promptContent,
  promptSchema,
  promptText,
  rememberPrompt,
  serializeAcpPrompt,
  checkedPromptDocument,
  referenceNode,
  skillMentionNode,
} from '../composer/prompt-editor.ts';
import { ContextUsageIndicator, type ContextUsage } from '../conversation/conversation-usage.tsx';
import { PageDialog } from '../../app/page-controls.tsx';
import { searchAcpFiles } from './acp-client.ts';
import {
  buildAcpSkillItems,
  buildAcpSlashItems,
  resolveAcpPastedText,
  type AcpComposerCommandItem,
} from './acp-composer-commands.ts';

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_TEXT_BYTES = 512 * 1024;
const DRAFT_PREFIX = 'yard:acp-draft:';
const RICH_DRAFT_PREFIX = 'yard:acp-draft-rich:';

const ACP_PERMISSION_CHOICES: readonly PermissionOptionItem[] = [
  {
    id: 'ask',
    title: 'Ask for approval',
    description: 'Ask before file edits and shell commands',
    tone: 'ask',
  },
  {
    id: 'accept-edits',
    title: 'Accept edits',
    description: 'Approve workspace file edits automatically; still ask for commands',
    tone: 'auto',
  },
  {
    id: 'full-access',
    title: 'Full access',
    description: 'Auto-approve workspace edits and tool commands for this chat (Turbo)',
    tone: 'full-access',
  },
];

interface DraftAttachment extends AcpPromptAttachment {
  id: string;
  previewUrl?: string;
  pastedText?: PastedText;
}

type AcpComposerAction = Omit<AcpComposerCommandItem, 'group'> & {
  group: AcpComposerCommandItem['group'] | 'Workspace files' | 'Chats' | 'Web pages';
  reference?: ComposerReference;
  skill?: { name: string; path: string };
  plain?: string;
};
type AcpTrigger = ComposerTrigger & { from: number; to: number };

type RecentChatReference = { id: string; title: string; engine: 'acp' | 'codex'; harnessId?: string };

export interface AcpComposerHandle extends ChatComposerHandle {
  focus(): void;
  appendPrompt(text: string, mode?: 'default' | 'followup'): void;
  addQuote(quote: ResponseQuote): void;
  insertReference(reference: ComposerReference): void;
  openAttachmentPicker(): void;
  restoreDraft(text: string, attachments?: readonly AcpPromptAttachment[]): void;
}

export interface AcpComposerProps {
  ref?: Ref<AcpComposerHandle>;
  scope: string;
  sessionId?: string;
  cwd?: string;
  harnessId?: string;
  harnessLabel?: string;
  placeholder: string;
  running?: boolean;
  disabled?: boolean;
  canFollowUp?: boolean;
  followUpMode?: AcpFollowUpMode;
  onSetFollowUpMode?(mode: AcpFollowUpMode): void;
  canResumeQueue?: boolean;
  onResumeQueue?(): void;
  projects?: ProjectPicker;
  configOptions: readonly AcpConfigOption[];
  fallbackModels?: readonly AcpModelOption[];
  fallbackModelId?: string | null;
  selectedModel?: string | null;
  selectedThoughtLevel?: string | null;
  permissionPolicy: AcpPermissionPolicy;
  planMode: boolean;
  commands?: readonly AcpCommandInfo[];
  usage?: AcpContextUsage | null;
  recentChats?: ReadonlyArray<RecentChatReference>;
  showFullAccessNotice?: boolean;
  onSelectModel(modelValue: string): void;
  onSelectThoughtLevel(level: string): void;
  onSelectPermissionPolicy(policy: AcpPermissionPolicy): void;
  onTogglePlanMode(enabled: boolean): void | Promise<void>;
  onSend(text: string, attachments: AcpPromptAttachment[], mode?: AcpFollowUpMode): Promise<void>;
  onCancel?(): void;
  onSync?(): void;
  syncing?: boolean;
}

function readDraft(scope: string): string {
  try { return localStorage.getItem(DRAFT_PREFIX + scope) ?? ''; } catch { return ''; }
}

function readRichDraft(scope: string): unknown {
  try {
    const raw = localStorage.getItem(RICH_DRAFT_PREFIX + scope);
    return raw ? JSON.parse(raw) : undefined;
  } catch { return undefined; }
}

function saveDraft(scope: string, text: string) {
  try {
    if (text) localStorage.setItem(DRAFT_PREFIX + scope, text);
    else localStorage.removeItem(DRAFT_PREFIX + scope);
  } catch { /* ignore storage restrictions */ }
}

function saveRichDraft(scope: string, doc: ProseMirrorNode | undefined) {
  try {
    let hasAtom = false;
    doc?.descendants(node => {
      if (node.isAtom && node.type.name !== 'nativeAnnotation') hasAtom = true;
    });
    if (doc && (doc.textContent.trim() || hasAtom)) {
      localStorage.setItem(RICH_DRAFT_PREFIX + scope, JSON.stringify(doc.toJSON()));
    } else localStorage.removeItem(RICH_DRAFT_PREFIX + scope);
  } catch { /* ignore storage restrictions */ }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

function AcpModelMenuBody({
  models,
  selectedModel,
  efforts,
  selectedEffort,
  effortLabels,
  onSelectModel,
  onSelectEffort,
  close,
}: {
  models: ReadonlyArray<{ value: string; name: string }>;
  selectedModel: string | null;
  efforts: ReadonlyArray<{ value: string; name: string }>;
  selectedEffort: string | null;
  effortLabels: Record<string, string>;
  onSelectModel(value: string): void;
  onSelectEffort(value: string): void;
  close(): void;
}) {
  const [page, setPage] = useState<'main' | 'model'>('main');
  const activeModel = models.find(m => m.value === selectedModel) ?? models[0];
  const activeEffortLabel = selectedEffort ? (effortLabels[selectedEffort] ?? powerLabels[selectedEffort] ?? selectedEffort) : undefined;

  if (page === 'main') {
    return (
      <div className="yard-source-model-controls">
        <button
          type="button"
          role="menuitem"
          aria-label="Select model"
          className="yard-source-model-choice"
          onClick={() => setPage('model')}
          disabled={!models.length}
        >
          {activeEffortLabel && <span>{activeEffortLabel}</span>}
          <small>
            {activeModel?.name ?? 'Default model'}
            <ChevronRight size={12} aria-hidden="true" />
          </small>
        </button>
        {efforts.length > 1 && (
          <div className="yard-source-power-controls">
            <EffortSlider
              efforts={efforts.map(e => e.value)}
              effort={selectedEffort ?? undefined}
              labels={effortLabels}
              select={level => { onSelectEffort(level); close(); }}
            />
          </div>
        )}
      </div>
    );
  }

  return <>
    <button type="button" role="menuitem" className="yard-source-toolbar-row" onClick={() => setPage('main')}>
      <ChevronLeft size={14} /><span>Select model</span>
    </button>
    {models.map(model => (
      <button
        type="button"
        key={model.value}
        className="yard-source-toolbar-row"
        role="menuitemradio"
        aria-checked={model.value === activeModel?.value}
        onClick={() => { onSelectModel(model.value); close(); }}
      >
        <span>{model.name}</span>
        {model.value === activeModel?.value && <Check size={14} />}
      </button>
    ))}
  </>;
}

export function AcpComposer({
  ref,
  scope,
  sessionId,
  cwd,
  harnessId,
  harnessLabel = '',
  placeholder,
  running = false,
  disabled = false,
  canFollowUp = false,
  followUpMode = 'steer',
  onSetFollowUpMode,
  canResumeQueue = false,
  onResumeQueue,
  projects,
  configOptions,
  fallbackModels = [],
  fallbackModelId = null,
  selectedModel,
  selectedThoughtLevel,
  permissionPolicy,
  planMode,
  commands = [],
  usage = null,
  recentChats = [],
  showFullAccessNotice = true,
  onSelectModel,
  onSelectThoughtLevel,
  onSelectPermissionPolicy,
  onTogglePlanMode,
  onSend,
  onCancel,
  onSync,
  syncing = false,
}: AcpComposerProps) {
  const [draft, setDraft] = useState(() => readDraft(scope));
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [attachError, setAttachError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [expandable, setExpandable] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [menuIndex, setMenuIndex] = useState(0);
  const [menuDismissed, setMenuDismissed] = useState(false);
  const [activeTrigger, setActiveTrigger] = useState<AcpTrigger>();
  const [menuItems, setMenuItems] = useState<SlashSuggestionItem[]>([]);
  const [mentionFiles, setMentionFiles] = useState<AcpFileSearchItem[]>([]);
  const [mentionLoading, setMentionLoading] = useState(false);
  const [docRevision, setDocRevision] = useState(0);
  const [commandDialog, setCommandDialog] = useState(false);

  const shellRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<EditorView | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const permissionTriggerRef = useRef<HTMLButtonElement>(null);
  const modelTriggerRef = useRef<HTMLButtonElement>(null);
  const submitRef = useRef<((explicitMode?: AcpFollowUpMode) => Promise<void>) | null>(null);
  const menuDismissedRef = useRef(false);
  const planModeRef = useRef(planMode);
  const runningRef = useRef(running);
  const disabledRef = useRef(disabled);
  const canFollowUpRef = useRef(canFollowUp);
  const followUpModeRef = useRef(followUpMode);
  const onTogglePlanModeRef = useRef(onTogglePlanMode);
  const hasContentRef = useRef(false);
  const actionsRef = useRef(new Map<string, AcpComposerAction>());
  const applySuggestionRef = useRef<((item: SlashSuggestionItem, view?: EditorView | null) => Promise<void>) | null>(null);

  planModeRef.current = planMode;
  runningRef.current = running;
  disabledRef.current = disabled;
  canFollowUpRef.current = canFollowUp;
  followUpModeRef.current = followUpMode;
  onTogglePlanModeRef.current = onTogglePlanMode;
  menuDismissedRef.current = menuDismissed;

  const modelConfig = useMemo(() => configOptions.find(o => o.id === 'model' || o.category === 'model'), [configOptions]);
  const thoughtConfig = useMemo(() => configOptions.find(o => o.id === 'thought_level' || o.category === 'thought_level'), [configOptions]);
  const modelChoices = useMemo(() => {
    if (modelConfig?.options.length) return modelConfig.options.map(o => ({ value: o.value, name: o.name }));
    return fallbackModels.map(m => ({ value: m.modelId, name: m.name }));
  }, [modelConfig, fallbackModels]);
  const activeModelValue = selectedModel ?? modelConfig?.currentValue ?? fallbackModelId ?? modelChoices[0]?.value ?? null;
  const activeModelObj = modelChoices.find(m => m.value === activeModelValue) ?? modelChoices[0];
  const modelLabel = activeModelObj?.name ?? harnessLabel;
  const effortChoices = useMemo(() => thoughtConfig?.options ?? [], [thoughtConfig]);
  const effortLabels = useMemo(() => {
    const map: Record<string, string> = { ...powerLabels };
    for (const opt of effortChoices) map[opt.value] = opt.name;
    return map;
  }, [effortChoices]);
  const activeEffortValue = effortChoices.length ? (selectedThoughtLevel ?? thoughtConfig?.currentValue ?? null) : null;
  const activeEffortLabel = activeEffortValue ? (effortLabels[activeEffortValue] ?? activeEffortValue) : null;
  const activePermission = ACP_PERMISSION_CHOICES.find(c => c.id === permissionPolicy) ?? ACP_PERMISSION_CHOICES[0]!;
  const contextUsage = useMemo<ContextUsage>(() => {
    if (!usage || usage.size <= 0 || usage.used < 0) {
      return { percent: null, usedTokens: null, contextWindow: null, remainingTokens: null };
    }
    const usedTokens = Math.min(usage.used, usage.size);
    return { percent: (usedTokens / usage.size) * 100, usedTokens, contextWindow: usage.size, remainingTokens: Math.max(0, usage.size - usedTokens) };
  }, [usage]);
  const builtinSlashNames = useMemo(
    () => new Set(getAcpDialect(harnessId).builtinSlashCommands ?? []),
    [harnessId],
  );

  const triggerForView = useCallback((view: EditorView): AcpTrigger | undefined => {
    const { selection } = view.state;
    if (!selection.empty || !selection.$from.parent.inlineContent || selection.$from.parent.type.spec.code
      || selection.$from.marks().some(mark => mark.type.name === 'code')) return undefined;
    const before = selection.$from.parent.textBetween(0, selection.$from.parentOffset, '\0', '\0');
    const match = composerTrigger(before);
    if (!match) return undefined;
    if (match.source === 'slash' && match.from > 0 && before[match.from - 1] !== '\n') return undefined;
    const absoluteFrom = selection.from - (before.length - match.from);
    return { ...match, from: absoluteFrom, to: selection.from };
  }, []);

  const updateSuggestions = useCallback((view: EditorView) => {
    const trigger = disabledRef.current || menuDismissedRef.current ? undefined : triggerForView(view);
    if (!trigger) {
      actionsRef.current.clear();
      setActiveTrigger(undefined);
      setMenuItems([]);
      return;
    }
    const nextActions = new Map<string, AcpComposerAction>();
    let items: SlashSuggestionItem[] = [];
    if (trigger.source === 'slash') {
      const built = buildAcpSlashItems({
        commands,
        builtinSlashNames,
        query: trigger.query,
        planMode: planModeRef.current,
        running: runningRef.current,
        hasModelChoices: modelChoices.length > 0 || effortChoices.length > 0,
        hasStatusInfo: true,
      });
      items = built.map(item => {
        nextActions.set(item.id, item);
        return { id: item.id, title: item.title, description: item.description, group: item.group };
      });
    } else if (trigger.source === 'dollar') {
      const built = buildAcpSkillItems({ commands, builtinSlashNames, query: trigger.query });
      items = built.map(item => {
        const action = { ...item, skill: { name: item.title, path: 'acp-skill://' + item.title } };
        nextActions.set(item.id, action);
        return { id: item.id, title: item.title, description: item.description, group: item.group };
      });
    } else {
      const fileItems = mentionFiles.map(file => {
        const slashIdx = file.path.lastIndexOf('/');
        const name = slashIdx >= 0 ? file.path.slice(slashIdx + 1) : file.path;
        const parent = slashIdx >= 0 ? file.path.slice(0, slashIdx) : 'Workspace root';
        const reference: ComposerReference = {
          kind: file.kind === 'directory' ? 'directory' : 'file',
          label: name,
          path: file.kind === 'directory' && !file.path.endsWith('/') ? file.path + '/' : file.path,
          hostId: 'local',
        };
        const id = 'file:' + file.path;
        nextActions.set(id, { id, title: file.kind === 'directory' ? name + '/' : name, description: parent,
          group: 'Workspace files', source: 'remote', reference });
        return { id, title: file.kind === 'directory' ? name + '/' : name, description: parent, group: 'Workspace files',
          icon: file.kind === 'directory' ? <Folder size={14} className="yard-acp-mention-icon" aria-hidden="true" />
            : <FileText size={14} className="yard-acp-mention-icon" aria-hidden="true" /> };
      });
      const chatItems = recentChats.filter(chat => chat.title.toLocaleLowerCase().includes(trigger.query.toLocaleLowerCase()))
        .map(chat => {
          const id = 'chat:' + chat.id;
          const reference: ComposerReference = { kind: 'thread', label: chat.title, path: 'thread://' + chat.id, ...(chat.harnessId ? { hostId: chat.harnessId } : {}) };
          nextActions.set(id, { id, title: chat.title, description: 'Earlier chat', group: 'Chats', source: 'remote', reference });
          return { id, title: chat.title, description: 'Earlier chat', group: 'Chats' };
        });
      const webItem = 'web'.includes(trigger.query.toLocaleLowerCase()) || !trigger.query
        ? [{ id: 'web', title: 'web', description: 'Search the web', group: 'Web pages' }]
        : [];
      nextActions.set('web', { id: 'web', title: 'web', description: 'Search the web', group: 'Web pages', source: 'local', plain: '@web ' });
      items = [...fileItems, ...chatItems, ...webItem];
    }
    actionsRef.current = nextActions;
    setActiveTrigger(trigger);
    setMenuItems(items);
    setMenuIndex(index => Math.min(index, Math.max(0, items.length - 1)));
  }, [builtinSlashNames, commands, effortChoices.length, modelChoices.length, mentionFiles, recentChats, triggerForView]);

  const suggestionController = useMemo(() => ({
    keyDown(view: EditorView, event: KeyboardEvent) {
      if (event.key === 'Escape' && activeTrigger) {
        menuDismissedRef.current = true;
        setMenuDismissed(true);
        setActiveTrigger(undefined);
        setMenuItems([]);
        return true;
      }
      if (!activeTrigger || !menuItems.length || event.isComposing || event.keyCode === 229
        || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) {
        return false;
      }
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        setMenuIndex(index => (index + (event.key === 'ArrowUp' ? -1 : 1) + menuItems.length) % menuItems.length);
        return true;
      }
      if (event.key === 'Enter' || event.key === 'Tab') {
        const item = menuItems[Math.min(menuIndex, menuItems.length - 1)];
        if (item) {
          void applySuggestionRef.current?.(item, view);
          return true;
        }
      }
      return false;
    },
    update(view: EditorView) { updateSuggestions(view); },
  }), [activeTrigger, menuIndex, menuItems, updateSuggestions]);
  const suggestionControllerRef = useRef(suggestionController);
  suggestionControllerRef.current = suggestionController;

  const applySuggestion = useCallback(async (item: SlashSuggestionItem, view = editorRef.current) => {
    const trigger = activeTrigger;
    const action = actionsRef.current.get(item.id);
    if (!trigger || !view || action?.disabled) return;
    const transaction = closeHistory(view.state.tr).delete(trigger.from, trigger.to);
    if (action?.localAction) {
      setMenuDismissed(false);
      menuDismissedRef.current = false;
      view.dispatch(transaction.scrollIntoView());
      view.focus();
      if (action.localAction === 'plan') await onTogglePlanMode(!planModeRef.current);
      else if (action.localAction === 'chat') await onTogglePlanMode(false);
      else if (action.localAction === 'model') modelTriggerRef.current?.click();
      else if (action.localAction === 'permissions') permissionTriggerRef.current?.click();
      else if (action.localAction === 'status') setCommandDialog(true);
      return;
    }
    if (action?.reference) transaction.replaceSelection(new Slice(Fragment.fromArray([referenceNode(action.reference, 'local'), promptSchema.text(' ')]), 0, 0));
    else if (action?.skill) transaction.replaceSelection(new Slice(Fragment.fromArray([skillMentionNode(action.skill), promptSchema.text(' ')]), 0, 0));
    else transaction.replaceSelection(promptSchema.text(action?.plain ?? (trigger.source === 'dollar' ? '$' + item.title + ' ' : '/' + item.title + ' ')).slice(0));
    setMenuDismissed(false);
    menuDismissedRef.current = false;
    view.dispatch(transaction.scrollIntoView());
    view.focus();
  }, [activeTrigger, onTogglePlanMode]);

  const updateSuggestionsRef = useRef(updateSuggestions);
  updateSuggestionsRef.current = updateSuggestions;
  applySuggestionRef.current = applySuggestion;

  useEffect(() => {
    if (!mountRef.current) return;
    const initialText = readDraft(scope);
    const editor = mountPromptEditor(
      mountRef.current,
      initialText,
      placeholder,
      (text, _spans) => {
        setDraft(text);
        setMenuDismissed(false);
        menuDismissedRef.current = false;
        saveDraft(scope, text);
        saveRichDraft(scope, editorRef.current?.state.doc);
        setDocRevision(value => value + 1);
      },
      { 'data-codex-composer': 'true', 'data-composer-markdown': '' },
      scope,
      event => {
        if (event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return false;
        void submitRef.current?.();
        return true;
      },
      { keyDown: (view, event) => suggestionControllerRef.current.keyDown(view, event), update: view => updateSuggestionsRef.current(view) },
      readRichDraft(scope),
      {
        hostId: 'local',
        onTab: () => {
          if (!runningRef.current || !canFollowUpRef.current || !hasContentRef.current) return false;
          void submitRef.current?.(followUpModeRef.current === 'queue' ? 'steer' : 'queue');
          return true;
        },
        onShiftTab: () => {
          if (runningRef.current || disabledRef.current) return false;
          void onTogglePlanModeRef.current(!planModeRef.current);
          return true;
        },
      },
    );
    editorRef.current = editor;
    setDraft(initialText);
    updateSuggestionsRef.current(editor);
    return () => {
      if (editorRef.current === editor) editorRef.current = null;
      editor.destroy();
    };
  }, [scope]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.dom.setAttribute('aria-label', placeholder);
    editor.dom.setAttribute('aria-placeholder', placeholder);
  }, [placeholder]);

  useEffect(() => {
    const restored = readDraft(scope);
    setDraft(restored);
    setAttachments([]);
    setAttachError(undefined);
    setExpanded(false);
    setMenuDismissed(false);
    menuDismissedRef.current = false;
    setActiveTrigger(undefined);
    setMenuItems([]);
  }, [scope]);

  useEffect(() => {
    if (!activeTrigger || activeTrigger.source !== 'mention' || !cwd) {
      setMentionFiles([]);
      setMentionLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setMentionLoading(true);
    const timer = window.setTimeout(() => {
      void searchAcpFiles(cwd, activeTrigger.query, 25, controller.signal).then(result => {
        if (!active) return;
        setMentionFiles(result.files ?? []);
        setMentionLoading(false);
      }).catch(() => {
        if (!active) return;
        setMentionLoading(false);
      });
    }, activeTrigger.query ? 65 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [activeTrigger, cwd]);

  useEffect(() => {
    if (editorRef.current) updateSuggestionsRef.current(editorRef.current);
  }, [mentionFiles, recentChats]);

  const addFiles = useCallback(async (files: File[]) => {
    if (!files.length) return;
    setAttachError(undefined);
    const added: DraftAttachment[] = [];
    for (const file of files) {
      if (attachments.length + added.length >= 12) {
        setAttachError('最多支持附带 12 个图片或文件。');
        break;
      }
      if (file.type.startsWith('image/')) {
        if (file.size > MAX_IMAGE_BYTES) {
          setAttachError(`${file.name} 超过 12 MB 图片限制。`);
          continue;
        }
        try {
          const dataUrl = await readAsDataUrl(file);
          const comma = dataUrl.indexOf(',');
          if (comma < 0) continue;
          added.push({ id: crypto.randomUUID(), kind: 'image', name: file.name || 'image.png', mimeType: file.type || 'image/png',
            data: dataUrl.slice(comma + 1), previewUrl: dataUrl });
        } catch {
          setAttachError(`无法读取图片 ${file.name}。`);
        }
      } else {
        if (file.size > MAX_TEXT_BYTES) {
          setAttachError(`${file.name} 超过 512 KB 文本附件限制。`);
          continue;
        }
        try {
          const text = await file.text();
          added.push({ id: crypto.randomUUID(), kind: 'text', name: file.name || 'context.txt', mimeType: file.type || 'text/plain', data: text });
        } catch {
          setAttachError(`无法读取文件 ${file.name}。`);
        }
      }
    }
    if (added.length) setAttachments(previous => [...previous, ...added]);
  }, [attachments.length]);

  const insertReference = useCallback((reference: ComposerReference) => {
    const editor = editorRef.current;
    if (!editor) return;
    const state = editor.state;
    const before = state.selection.$from.nodeBefore;
    const prefix = before && (!before.isText || !/\s$/.test(before.textContent)) ? [promptSchema.text(' ')] : [];
    const fragment = Fragment.fromArray([...prefix, referenceNode(reference, 'local'), promptSchema.text(' ')]);
    editor.dispatch(closeHistory(state.tr).replaceSelection(new Slice(fragment, 0, 0)).scrollIntoView());
    editor.focus();
  }, []);

  const triggerMentionFromMenu = useCallback(() => {
    const editor = editorRef.current;
    if (!editor) return;
    const state = editor.state;
    const before = state.doc.resolve(state.selection.from).nodeBefore;
    const needsSpace = before && (!before.isText || !/\s$/.test(before.textContent));
    const prefix = needsSpace ? ' @' : '@';
    editor.dispatch(closeHistory(state.tr).insertText(prefix).scrollIntoView());
    editor.focus();
  }, []);

  const addQuote = useCallback((quote: ResponseQuote) => {
    const editor = editorRef.current;
    if (!editor || !quote.text.trim()) return;
    const state = editor.state;
    const last = state.doc.lastChild;
    const end = state.doc.content.size;
    const from = last?.type === promptSchema.nodes.paragraph && !last.content.size ? end - last.nodeSize : end;
    const quoteNode = promptSchema.node('responseQuote', { ...quote, comment: '' });
    const transaction = closeHistory(state.tr).replaceWith(from, end, [quoteNode, promptSchema.node('paragraph')]);
    transaction.setSelection(Selection.atEnd(transaction.doc));
    editor.dispatch(transaction.scrollIntoView());
    editor.focus();
  }, []);

  const changeQuote = useCallback((target?: ProseMirrorNode, comment?: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    const state = editor.state;
    const matches: Array<{ node: ProseMirrorNode; pos: number }> = [];
    state.doc.descendants((node, pos) => {
      if (node.type === promptSchema.nodes.responseQuote && (!target || node.eq(target))) matches.push({ node, pos });
    });
    if (!matches.length) return;
    let transaction = closeHistory(state.tr);
    const ordered = comment === undefined ? [...matches].sort((a, b) => b.pos - a.pos) : matches;
    for (const { node, pos } of ordered) {
      if (target && comment !== undefined) transaction = transaction.setNodeMarkup(pos, undefined, { ...node.attrs, comment });
      else transaction = transaction.delete(pos, pos + node.nodeSize);
    }
    if (!transaction.doc.childCount) transaction = transaction.insert(0, promptSchema.node('paragraph'));
    editor.dispatch(transaction.setSelection(Selection.atEnd(transaction.doc)).scrollIntoView());
    editor.focus();
  }, []);

  const restorePastedText = useCallback((id: string) => {
    const row = attachments.find(item => item.id === id);
    const editor = editorRef.current;
    if (!row?.pastedText || (row.pastedText.characterCount ?? 0) > pastedTextRestoreLimit || !editor) return;
    const transaction = closeHistory(editor.state.tr)
      .setSelection(Selection.atEnd(editor.state.doc))
      .replaceSelection(promptContent(row.data).slice(0))
      .scrollIntoView();
    editor.dispatch(transaction);
    setAttachments(previous => previous.filter(item => item.id !== id));
    editor.focus();
  }, [attachments]);

  const submit = useCallback(async (explicitMode?: AcpFollowUpMode) => {
    const editor = editorRef.current;
    const text = (editor ? serializeAcpPrompt(editor.state.doc) : draft).trim();
    if ((!text && attachments.length === 0) || sending || disabled) return;
    if (running && !canFollowUp) return;
    const deliveryMode: AcpFollowUpMode | undefined = running ? (explicitMode ?? followUpMode) : explicitMode;
    const payloadAttachments: AcpPromptAttachment[] = attachments.map(({ kind, name, mimeType, data }) => ({ kind, name, mimeType, data }));
    const previousDoc = editor?.state.doc;
    const previousDraftText = editor ? promptText(editor.state.doc) : draft;
    const previousDocument = editor?.state.doc.toJSON();
    const previousAttachments = attachments;
    setSending(true);
    if (editor) {
      const empty = promptSchema.node('doc', null, promptSchema.node('paragraph'));
      editor.dispatch(editor.state.tr.replaceWith(0, editor.state.doc.content.size, empty.content));
    }
    setDraft('');
    setAttachments([]);
    setAttachError(undefined);
    saveDraft(scope, '');
    saveRichDraft(scope, undefined);
    try {
      await onSend(text, payloadAttachments, deliveryMode);
      if (previousDoc) rememberPrompt(scope, previousDoc);
    } catch {
      if (editor && previousDocument) {
        const restored = checkedPromptDocument(previousDraftText, previousDocument, { hostId: 'local' });
        const transaction = editor.state.tr.replaceWith(0, editor.state.doc.content.size, restored.content);
        transaction.setSelection(Selection.atEnd(transaction.doc));
        editor.dispatch(transaction);
      }
      setDraft(previousDraftText);
      setAttachments(previousAttachments);
      saveDraft(scope, previousDraftText);
      if (editor && previousDocument) saveRichDraft(scope, editor.state.doc);
    } finally {
      setSending(false);
    }
  }, [attachments, canFollowUp, disabled, draft, followUpMode, onSend, running, scope, sending]);
  submitRef.current = submit;

  useImperativeHandle(ref, () => ({
    focus() { editorRef.current?.focus(); },
    appendPrompt(text: string, mode?: 'default' | 'followup') {
      const editor = editorRef.current;
      if (!editor) return;
      const { state } = editor;
      const end = Selection.atEnd(state.doc);
      const transaction = closeHistory(state.tr).setSelection(end);
      const prompt = promptContent(text, { hostId: 'local' });
      if (mode === 'followup') {
        const before = end.$from.nodeBefore;
        if (state.doc.lastChild?.type === promptSchema.nodes.code_block || state.doc.lastChild?.isAtom) {
          transaction.insert(state.doc.content.size, prompt.content).setSelection(Selection.atEnd(transaction.doc));
        } else {
          if (before && (!before.isText || !/\s$/.test(before.textContent))) transaction.insertText(' ');
          transaction.replaceSelection(Slice.maxOpen(prompt.content));
        }
      } else {
        const prefix = state.doc.textContent && !/\s$/.test(state.doc.textContent) ? '\n\n' : '';
        transaction.replaceSelection(promptContent(prefix + text, { hostId: 'local' }).slice(0));
      }
      editor.dispatch(transaction.scrollIntoView());
      requestAnimationFrame(() => editor.focus());
    },
    addQuote,
    insertReference,
    openAttachmentPicker() { fileInputRef.current?.click(); },
    restoreDraft(text: string, restoredAttachments?: readonly AcpPromptAttachment[]) {
      const editor = editorRef.current;
      if (editor) editor.dispatch(closeHistory(editor.state.tr).replaceSelection(promptContent(text).slice(0)).scrollIntoView());
      if (restoredAttachments?.length) setAttachments(previous => [
        ...restoredAttachments.map(att => ({ ...att, id: crypto.randomUUID(), ...(att.kind === 'image' ? { previewUrl: `data:${att.mimeType};base64,${att.data}` } : {}) })),
        ...previous,
      ]);
      requestAnimationFrame(() => editor?.focus());
    },
  }), [addQuote, insertReference]);

  useEffect(() => {
    const input = mountRef.current;
    if (!input) return;
    const measure = () => {
      const needed = input.scrollHeight;
      setExpandable(needed > 110 || (editorRef.current?.state.doc.textContent.includes('\n') ?? false));
      if (expanded) input.style.setProperty('--yard-composer-expanded-limit', Math.max(44, innerHeight - 160) + 'px');
      else input.style.removeProperty('--yard-composer-expanded-limit');
    };
    const observer = new ResizeObserver(measure);
    observer.observe(input);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      input.style.removeProperty('--yard-composer-expanded-limit');
    };
  }, [docRevision, expanded]);

  const hasContent = Boolean((editorRef.current ? serializeAcpPrompt(editorRef.current.state.doc) : draft).trim()) || attachments.length > 0;
  hasContentRef.current = hasContent;
  const activeMenuItems = menuItems;

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void addFiles(files);
  };

  const handlePaste = (event: ClipboardEvent<HTMLFormElement>) => {
    const text = event.clipboardData.getData('text/plain');
    const editor = editorRef.current;
    const insideEditor = event.target instanceof Element && !!editor?.dom.contains(event.target);
    if (insideEditor && text.length >= pastedTextThreshold && !editor?.composing) {
      event.preventDefault();
      if (!editor) return;
      const resolved = resolveAcpPastedText(text);
      if (resolved.action === 'error') setAttachError(resolved.message);
      else if (resolved.action === 'collapse') {
        setAttachments(previous => [...previous, { ...resolved.attachment, id: crypto.randomUUID(), pastedText: resolved.pastedText }]);
        if (!editor.state.selection.empty) editor.dispatch(closeHistory(editor.state.tr).deleteSelection());
      }
      return;
    }
    const files = Array.from(event.clipboardData.files);
    if (!files.length || text.trim()) return;
    event.preventDefault();
    void addFiles(files);
  };

  const handleDrop = (event: DragEvent<HTMLFormElement>) => {
    if (event.dataTransfer.types.includes(composerReferenceMime)) {
      event.preventDefault();
      event.stopPropagation();
      if (disabled || sending) return;
      const reference = readDroppedComposerReference(event.dataTransfer.getData(composerReferenceMime), 'local');
      if (reference) insertReference(reference);
      else setAttachError('This file cannot be referenced in this conversation. Check its host.');
      setDragOver(false);
      return;
    }
    const files = Array.from(event.dataTransfer.files);
    setDragOver(false);
    if (!files.length || disabled || sending) return;
    event.preventDefault();
    void addFiles(files);
  };

  const quotes = useMemo(() => {
    const result: ProseMirrorNode[] = [];
    editorRef.current?.state.doc.descendants(node => { if (node.type === promptSchema.nodes.responseQuote) result.push(node); });
    return result;
  }, [docRevision]);

  return (
    <form
      className="min-w-0 w-full yard-acp-composer-wrap"
      data-codex-composer-root=""
      data-composer-placement={projects ? 'home' : 'thread'}
      data-composer-expanded={expanded || undefined}
      onSubmit={event => { event.preventDefault(); void submit(); }}
      onPasteCapture={handlePaste}
      onDragOver={event => {
        if (event.dataTransfer.types.some(type => type === 'Files' || type === composerReferenceMime)) {
          event.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDropCapture={handleDrop}
    >
      {projects && <ProjectRail {...projects} />}
      {activeTrigger && (activeMenuItems.length > 0 || (activeTrigger.source === 'mention' && (mentionLoading || activeTrigger.query.length > 0))) && (
        <SlashCommandPopover
          anchorRef={shellRef}
          items={activeMenuItems}
          selectedIndex={Math.min(menuIndex, Math.max(0, activeMenuItems.length - 1))}
          prefix={activeTrigger.source === 'slash' ? '/' : activeTrigger.source === 'dollar' ? '$' : ''}
          label={activeTrigger.source === 'mention' ? 'Workspace files and chats' : activeTrigger.source === 'dollar' ? 'Skills' : 'Slash commands'}
          emptyText={activeTrigger.source === 'mention'
            ? (mentionLoading ? 'Searching workspace files…' : 'No matching workspace files')
            : undefined}
          onHover={setMenuIndex}
          onSelect={item => { void applySuggestion(item); }}
        />
      )}
      {showFullAccessNotice && <FullAccessBanner visible={permissionPolicy === 'full-access' && !planMode} actorLabel={harnessLabel || 'agent'} />}
      <div className="_ComposerLayoutRoot_5est5_2 gap-2" data-composer-layout="multiline" data-composer-padding-variant="none"
        data-composer-radius-variant="default" data-composer-density="default" data-composer-surface-overflow="visible"
        data-composer-surface-variant="default" data-composer-utility-bar-variant={projects ? 'home' : undefined}>
        <div ref={shellRef} className="_ComposerLayoutBody_5est5_2 yard-acp-composer-shell" data-composer-layout="multiline"
          data-composer-body="" data-drag-over={dragOver ? 'true' : undefined}>
          {(quotes.length > 0 || attachments.length > 0) && (
            <div className="yard-source-attachment-row yard-acp-attachment-strip" data-composer-attachments="" data-visible-attachments="">
              {quotes.length > 0 && <QuoteSummary quotes={quotes} change={changeQuote} />}
              {attachments.map(att => att.pastedText ? (
                <PastedTextCard key={att.id} name={att.name} text={att.pastedText}
                  restore={() => { restorePastedText(att.id); return Promise.resolve(); }}
                  remove={() => setAttachments(previous => previous.filter(item => item.id !== att.id))} />
              ) : (
                <div key={att.id} className="yard-acp-attachment-chip" title={att.name}>
                  {att.kind === 'image' && att.previewUrl ? <img src={att.previewUrl} alt={att.name} className="yard-acp-attachment-thumb" /> :
                    <span className="yard-acp-attachment-file"><FileText size={14} aria-hidden="true" /><span>{att.name}</span></span>}
                  <button type="button" className="yard-acp-attachment-remove" aria-label={`Remove ${att.name}`}
                    onClick={() => setAttachments(previous => previous.filter(item => item.id !== att.id))}><X size={11} aria-hidden="true" /></button>
                </div>
              ))}
            </div>
          )}
          <div className="_ComposerLayoutInput_5est5_2 flex-grow overflow-y-auto" data-composer-layout="multiline"
            data-composer-input-variant="default" data-composer-input="">
            <div ref={mountRef} className="text-size-chat leading-[var(--composer-editor-line-height,1.35)] min-h-[var(--composer-editor-min-height,2.5rem)] _RichTextInput_1ev2o_1 _composer_ilwj8_1"
              data-composer-markdown="" data-rich-text-layout="multiline" data-composer-input-layout="multiline" />
          </div>
          <input ref={fileInputRef} type="file" hidden multiple accept="image/*,.txt,.md,.json,.ts,.tsx,.js,.jsx,.mjs,.py,.sh,.yaml,.yml,.toml,.csv,.log,.css,.html,.xml" onChange={handleFileChange} />
          <div className="yard-source-composer-footer">
            <ToolbarPopoverMenu name="Add files and more" placement="start" menuWidth={236} className="yard-source-add-context"
              disabled={disabled || sending} label={<WorkspaceIcon name="addContext" />}>
              {close => <>
                <button type="button" role="menuitem" className="yard-source-toolbar-row" onClick={() => { close(); fileInputRef.current?.click(); }}>
                  <ImagePlus size={15} aria-hidden="true" /><span>Add images or files</span>
                </button>
                <button type="button" role="menuitem" className="yard-source-toolbar-row" onClick={() => { close(); triggerMentionFromMenu(); }}>
                  <AtSign size={15} aria-hidden="true" /><span>Mention a file or chat</span>
                </button>
                <button type="button" role="menuitem" className="yard-source-toolbar-row" disabled={running}
                  onClick={() => { void onTogglePlanMode(!planMode); close(); }}>
                  <Compass size={15} aria-hidden="true" /><span>Plan mode</span>{planMode && <Check size={14} aria-hidden="true" />}
                </button>
                {onSync && <button type="button" role="menuitem" className="yard-source-toolbar-row" disabled={syncing}
                  onClick={() => { onSync(); close(); }}><RefreshCw size={14} className={syncing ? 'motion-safe:animate-spin' : undefined} aria-hidden="true" />
                  <span>Sync {harnessLabel} chats</span></button>}
              </>}
            </ToolbarPopoverMenu>
            <ToolbarPopoverMenu name="Change permissions" placement="start" triggerRef={permissionTriggerRef} disabled={disabled || sending}
              label={<span className={permissionPolicy === 'full-access' ? 'yard-source-permission-warning' : undefined}>
                <PermissionOptionIcon tone={activePermission.tone} size={16} /><span>{activePermission.title}</span>
                {permissionPolicy !== 'full-access' && <ChevronDown size={12} aria-hidden="true" />}
              </span>}>
              {close => <PermissionMenuList intro={<span>How should {harnessLabel || 'agent'} actions be approved?</span>}
                choices={ACP_PERMISSION_CHOICES} selectedId={permissionPolicy} onSelect={id => { onSelectPermissionPolicy(id as AcpPermissionPolicy); close(); }} />}
            </ToolbarPopoverMenu>
            <div className="yard-source-model-trigger-group">
              <ContextUsageIndicator usage={contextUsage} />
              <ToolbarPopoverMenu name={modelLabel + (activeEffortLabel ? ' ' + activeEffortLabel : '')} placement="end" triggerRef={modelTriggerRef}
                disabled={running || disabled || (!modelChoices.length && !effortChoices.length)} label={<span><span>{modelLabel}</span>
                  {activeEffortLabel && <span className="text-tertiary">{activeEffortLabel}</span>}<ChevronDown size={12} aria-hidden="true" />
                  <Brain className="yard-source-compact-model-icon" size={16} aria-hidden="true" /><SlidersHorizontal className="yard-source-floating-model-icon" size={16} aria-hidden="true" /></span>}>
                {close => <AcpModelMenuBody models={modelChoices} selectedModel={activeModelValue} efforts={effortChoices} selectedEffort={activeEffortValue}
                  effortLabels={effortLabels} onSelectModel={onSelectModel} onSelectEffort={onSelectThoughtLevel} close={close} />}
              </ToolbarPopoverMenu>
            </div>
            {planMode && <button type="button" className="yard-source-plan-mode" aria-label="Turn off plan mode" disabled={running || disabled}
              onClick={() => { void onTogglePlanMode(false); }}>Plan <X size={12} aria-hidden="true" /></button>}
            {(expandable || expanded) && <button type="button" className="yard-source-composer-expand" aria-label={expanded ? 'Collapse text input' : 'Expand text input'}
              title={expanded ? 'Collapse text input' : 'Expand text input'} aria-expanded={expanded} onMouseDown={event => event.preventDefault()}
              onClick={() => setExpanded(value => !value)}>{expanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}</button>}
            <DictationButton className="yard-source-dictate" scope={scope} disabled={disabled || sending}
              onText={text => {
                const editor = editorRef.current;
                if (!editor) return;
                const { state } = editor, end = state.selection.to;
                const before = state.doc.resolve(end).nodeBefore?.textContent ?? '';
                const inserted = appendDictatedText(before, text).slice(before.length);
                editor.dispatch(closeHistory(state.tr).insertText(inserted, end, end).scrollIntoView());
                editor.focus();
              }} />
            {running && !hasContent && onCancel ? <button type="button" className="yard-source-send" aria-label="Stop generating" title="Stop generating" onClick={onCancel}>
              <Square size={10} fill="currentColor" aria-hidden="true" /></button> : !running && !hasContent && canResumeQueue && onResumeQueue ?
              <button type="button" className="yard-source-send" aria-label="Resume" title="Resume" disabled={sending || disabled} aria-busy={sending} onClick={onResumeQueue}>
                <Play size={14} fill="currentColor" aria-hidden="true" /></button> : <SendActionButton mode={followUpMode} running={running} canChooseMode={canFollowUp}
                submitType="submit" title={running && canFollowUp ? (followUpMode === 'queue' ? 'Queue' : 'Steer') : 'Send message'}
                ariaLabel={running && canFollowUp ? (followUpMode === 'queue' ? 'Queue' : 'Steer') : 'Send message'}
                disabled={!hasContent || (running && !canFollowUp) || sending || disabled} busy={sending}
                onSendDefault={() => void submit()} onSelectMode={chosen => { if (running) void submit(chosen); else { if (chosen !== followUpMode) onSetFollowUpMode?.(chosen); void submit(chosen); } }} />}
          </div>
        </div>
      </div>
      {commandDialog && <PageDialog title="Conversation status" close={() => setCommandDialog(false)}>
        <p>Session ID: {sessionId ?? 'New session'}</p><p>Harness: {harnessLabel || 'ACP'}</p><p>Model: {modelLabel || 'Loading…'}</p>
        <p>Mode: {configOptions.find(o => o.id === 'mode' || o.category === 'mode')?.currentValue ?? (planMode ? 'plan' : permissionPolicy === 'ask' ? 'default' : 'accept-edits')}</p>
        <p>Context usage: {contextUsage.percent == null ? 'Not available yet' : Math.round(contextUsage.percent) + '%'}</p>
      </PageDialog>}
      {attachError && <p className="yard-source-composer-error" role="alert">{attachError}</p>}
    </form>
  );
}
