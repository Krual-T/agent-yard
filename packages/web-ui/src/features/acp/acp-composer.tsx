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
import { WorkspaceIcon } from '../../ui/workspace-icon.tsx';
import type { ResponseQuote } from '../conversation/response-selection.tsx';
import { formatAcpReferenceText, type ChatComposerHandle } from '../conversation/chat-engine.ts';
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
import { composerTrigger } from '../composer/composer-trigger.ts';
import { DictationButton } from '../composer/dictation.tsx';
import { ContextUsageIndicator, type ContextUsage } from '../conversation/conversation-usage.tsx';
import { searchAcpFiles } from './acp-client.ts';

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const MAX_TEXT_BYTES = 512 * 1024;
const DRAFT_PREFIX = 'yard:acp-draft:';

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
}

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
  onSelectModel(modelValue: string): void;
  onSelectThoughtLevel(level: string): void;
  onSelectPermissionPolicy(policy: AcpPermissionPolicy): void;
  onTogglePlanMode(enabled: boolean): void;
  onSend(text: string, attachments: AcpPromptAttachment[], mode?: AcpFollowUpMode): Promise<void>;
  onCancel?(): void;
  onSync?(): void;
  syncing?: boolean;
}

function readDraft(scope: string): string {
  try { return localStorage.getItem(DRAFT_PREFIX + scope) ?? ''; } catch { return ''; }
}

function saveDraft(scope: string, text: string) {
  try {
    if (text) localStorage.setItem(DRAFT_PREFIX + scope, text);
    else localStorage.removeItem(DRAFT_PREFIX + scope);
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
  const [caretPos, setCaretPos] = useState(() => readDraft(scope).length);
  const [attachments, setAttachments] = useState<DraftAttachment[]>([]);
  const [attachError, setAttachError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [expandable, setExpandable] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [menuIndex, setMenuIndex] = useState(0);
  const [menuDismissed, setMenuDismissed] = useState(false);
  const [mentionFiles, setMentionFiles] = useState<AcpFileSearchItem[]>([]);
  const [mentionLoading, setMentionLoading] = useState(false);

  const shellRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const restored = readDraft(scope);
    setDraft(restored);
    setCaretPos(restored.length);
    setAttachments([]);
    setAttachError(undefined);
    setExpanded(false);
    setMenuDismissed(false);
    setMentionFiles([]);
  }, [scope]);

  useEffect(() => {
    saveDraft(scope, draft);
  }, [scope, draft]);

  useImperativeHandle(ref, () => ({
    focus() { textareaRef.current?.focus(); },
    appendPrompt(text: string) {
      setDraft(prev => prev ? `${prev}\n${text}` : text);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    addQuote(quote: { text: string }) {
      const quoted = quote.text
        .trim()
        .split('\n')
        .map(line => `> ${line}`)
        .join('\n');
      if (!quoted) return;
      setDraft(prev => prev.trim() ? `${prev.trimEnd()}\n\n${quoted}\n\n` : `${quoted}\n\n`);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    },
    insertReference(reference: ComposerReference) {
      const text = formatAcpReferenceText(reference);
      setDraft(prev => prev ? `${prev}\n${text}` : text);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
    openAttachmentPicker() {
      fileInputRef.current?.click();
    },
    restoreDraft(text: string, restoredAttachments?: readonly AcpPromptAttachment[]) {
      setDraft(prev => prev.trim() ? `${text}\n${prev}` : text);
      if (restoredAttachments?.length) {
        setAttachments(prev => [
          ...restoredAttachments.map(att => ({
            ...att,
            id: crypto.randomUUID(),
            ...(att.kind === 'image' ? { previewUrl: `data:${att.mimeType};base64,${att.data}` } : {}),
          })),
          ...prev,
        ]);
      }
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      });
    },
  }), []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = expanded ? 380 : 180;
    const needed = el.scrollHeight;
    el.style.height = `${Math.min(maxHeight, Math.max(40, needed))}px`;
    setExpandable(needed > 110);
  }, [draft, expanded]);

  // Structured model + thinking level from ACP configOptions (with clean fallback to flat models).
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

  // Context usage mapped to Yard's native ContextUsageIndicator DTO.
  const contextUsage = useMemo<ContextUsage>(() => {
    if (!usage || usage.size <= 0 || usage.used < 0) {
      return { percent: null, usedTokens: null, contextWindow: null, remainingTokens: null };
    }
    const usedTokens = Math.min(usage.used, usage.size);
    return {
      percent: (usedTokens / usage.size) * 100,
      usedTokens,
      contextWindow: usage.size,
      remainingTokens: Math.max(0, usage.size - usedTokens),
    };
  }, [usage]);

  // Detect `/` slash command or `@` workspace file mention at the current caret.
  const activeTrigger = useMemo(() => {
    if (menuDismissed || disabled) return null;
    const boundedCaret = Math.max(0, Math.min(caretPos, draft.length));
    const trigger = composerTrigger(draft.slice(0, boundedCaret));
    if (!trigger) return null;
    if (trigger.source === 'slash') {
      if (trigger.from > 0 && draft[trigger.from - 1] !== '\n') return null;
      return trigger;
    }
    if (trigger.source === 'mention' && cwd) return trigger;
    return null;
  }, [draft, caretPos, menuDismissed, running, disabled, cwd]);

  const mentionQuery = activeTrigger?.source === 'mention' ? activeTrigger.query : null;

  useEffect(() => {
    if (mentionQuery === null || !cwd) {
      setMentionFiles([]);
      setMentionLoading(false);
      return;
    }
    let active = true;
    const controller = new AbortController();
    setMentionLoading(true);
    const timer = window.setTimeout(() => {
      void searchAcpFiles(cwd, mentionQuery, 25, controller.signal).then(res => {
        if (!active) return;
        setMentionFiles(res.files ?? []);
        setMentionLoading(false);
      }).catch(() => {
        if (!active) return;
        setMentionLoading(false);
      });
    }, mentionQuery ? 65 : 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [cwd, mentionQuery]);

  const builtinSlashNames = useMemo(
    () => new Set(getAcpDialect(harnessId).builtinSlashCommands ?? []),
    [harnessId],
  );

  const slashItems = useMemo<SlashSuggestionItem[]>(() => {
    if (activeTrigger?.source !== 'slash') return [];
    const query = activeTrigger.query.toLocaleLowerCase();
    const seen = new Set<string>();
    const list: SlashSuggestionItem[] = [];
    for (const cmd of commands) {
      if (seen.has(cmd.name)) continue;
      seen.add(cmd.name);
      if (query && !cmd.name.toLocaleLowerCase().includes(query)
        && !(cmd.description && cmd.description.toLocaleLowerCase().includes(query))) continue;
      list.push({
        id: cmd.name,
        title: cmd.name,
        description: cmd.description,
        group: builtinSlashNames.has(cmd.name) ? 'Commands' : 'Skills',
      });
    }
    list.sort((a, b) => (a.group === b.group ? a.title.localeCompare(b.title) : a.group === 'Commands' ? -1 : 1));
    return list;
  }, [commands, activeTrigger, builtinSlashNames]);

  const mentionItems = useMemo<SlashSuggestionItem[]>(() => {
    if (activeTrigger?.source !== 'mention') return [];
    return mentionFiles.map(file => {
      const slashIdx = file.path.lastIndexOf('/');
      const name = slashIdx >= 0 ? file.path.slice(slashIdx + 1) : file.path;
      const parent = slashIdx >= 0 ? file.path.slice(0, slashIdx) : 'Workspace root';
      return {
        id: file.path,
        title: file.kind === 'directory' ? `${name}/` : name,
        description: parent,
        group: 'Workspace files',
        icon: file.kind === 'directory'
          ? <Folder size={14} className="yard-acp-mention-icon" aria-hidden="true" />
          : <FileText size={14} className="yard-acp-mention-icon" aria-hidden="true" />,
      };
    });
  }, [activeTrigger, mentionFiles]);

  const activeMenuItems = activeTrigger?.source === 'mention' ? mentionItems : slashItems;

  useEffect(() => {
    setMenuIndex(0);
  }, [activeTrigger?.source, activeTrigger?.query]);

  const applySuggestion = useCallback((item: SlashSuggestionItem) => {
    if (!activeTrigger) return;
    if (activeTrigger.source === 'slash') {
      if (item.title === 'plan') {
        onTogglePlanMode(!planMode);
        setDraft('');
        setCaretPos(0);
        setMenuDismissed(false);
        textareaRef.current?.focus();
        return;
      }
      const boundedCaret = Math.max(activeTrigger.from, Math.min(caretPos, draft.length));
      const insertion = `/${item.title} `;
      const next = `${draft.slice(0, activeTrigger.from)}${insertion}${draft.slice(boundedCaret)}`;
      const nextCaret = activeTrigger.from + insertion.length;
      setDraft(next);
      setCaretPos(nextCaret);
      setMenuDismissed(false);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        el.setSelectionRange(nextCaret, nextCaret);
      });
      return;
    }

    const rawFile = mentionFiles.find(f => f.path === item.id);
    const suffix = rawFile?.kind === 'directory' ? '/' : '';
    const insertion = `@${item.id}${suffix} `;
    const boundedCaret = Math.max(activeTrigger.from, Math.min(caretPos, draft.length));
    const next = `${draft.slice(0, activeTrigger.from)}${insertion}${draft.slice(boundedCaret)}`;
    const nextCaret = activeTrigger.from + insertion.length;
    setDraft(next);
    setCaretPos(nextCaret);
    setMenuDismissed(false);
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCaret, nextCaret);
    });
  }, [activeTrigger, draft, caretPos, mentionFiles, onTogglePlanMode, planMode]);

  const triggerMentionFromMenu = useCallback(() => {
    const el = textareaRef.current;
    const pos = el?.selectionStart ?? draft.length;
    const needsSpace = pos > 0 && !/\s/.test(draft[pos - 1]!);
    const prefix = needsSpace ? ' @' : '@';
    const next = `${draft.slice(0, pos)}${prefix}${draft.slice(pos)}`;
    const nextCaret = pos + prefix.length;
    setDraft(next);
    setCaretPos(nextCaret);
    setMenuDismissed(false);
    requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      node.setSelectionRange(nextCaret, nextCaret);
    });
  }, [draft]);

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
          added.push({
            id: crypto.randomUUID(),
            kind: 'image',
            name: file.name || 'image.png',
            mimeType: file.type || 'image/png',
            data: dataUrl.slice(comma + 1),
            previewUrl: dataUrl,
          });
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
          added.push({
            id: crypto.randomUUID(),
            kind: 'text',
            name: file.name || 'context.txt',
            mimeType: file.type || 'text/plain',
            data: text,
          });
        } catch {
          setAttachError(`无法读取文件 ${file.name}。`);
        }
      }
    }
    if (added.length) setAttachments(prev => [...prev, ...added]);
  }, [attachments.length]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    void addFiles(files);
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const items = Array.from(event.clipboardData?.items ?? []);
    const files: File[] = [];
    for (const item of items) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) files.push(file);
      }
    }
    if (files.length) {
      event.preventDefault();
      void addFiles(files);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    const files = Array.from(event.dataTransfer?.files ?? []);
    setDragOver(false);
    if (!files.length) return;
    event.preventDefault();
    void addFiles(files);
  };

  const hasContent = draft.trim().length > 0 || attachments.length > 0;

  const submit = useCallback(async (explicitMode?: AcpFollowUpMode) => {
    const text = draft.trim();
    if ((!text && attachments.length === 0) || sending || disabled) return;
    if (running && !canFollowUp) return;
    const deliveryMode: AcpFollowUpMode | undefined = running
      ? (explicitMode ?? followUpMode)
      : explicitMode;
    const payloadAttachments: AcpPromptAttachment[] = attachments.map(({ kind, name, mimeType, data }) => ({
      kind, name, mimeType, data,
    }));
    const prevDraft = draft;
    const prevAttachments = attachments;
    setSending(true);
    setDraft('');
    setAttachments([]);
    setAttachError(undefined);
    saveDraft(scope, '');
    try {
      await onSend(text, payloadAttachments, deliveryMode);
    } catch {
      setDraft(prevDraft);
      setAttachments(prevAttachments);
      saveDraft(scope, prevDraft);
    } finally {
      setSending(false);
    }
  }, [draft, attachments, running, canFollowUp, followUpMode, sending, disabled, scope, onSend]);

  const handleDictated = useCallback((text: string) => {
    setDraft(prev => prev ? `${prev.trimEnd()} ${text}` : text);
    requestAnimationFrame(() => textareaRef.current?.focus());
  }, []);

  return (
    <div
      className="yard-acp-composer-wrap"
      data-codex-composer-root=""
      data-composer-placement={projects ? 'home' : 'thread'}
      onDragOver={event => {
        if (event.dataTransfer?.types.includes('Files')) {
          event.preventDefault();
          setDragOver(true);
        }
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      {projects && <ProjectRail {...projects} />}

      {activeTrigger && (activeMenuItems.length > 0 || (activeTrigger.source === 'mention' && (mentionLoading || activeTrigger.query.length > 0))) && (
        <SlashCommandPopover
          anchorRef={shellRef}
          items={activeMenuItems}
          selectedIndex={Math.min(menuIndex, Math.max(0, activeMenuItems.length - 1))}
          prefix={activeTrigger.source === 'mention' ? '' : '/'}
          label={activeTrigger.source === 'mention' ? 'Workspace files' : 'Slash commands'}
          emptyText={activeTrigger.source === 'mention'
            ? (mentionLoading ? 'Searching workspace files…' : 'No matching workspace files')
            : undefined}
          onHover={setMenuIndex}
          onSelect={applySuggestion}
        />
      )}

      <div
        ref={shellRef}
        className="_ComposerLayoutBody_5est5_2 yard-acp-composer-shell"
        data-composer-body=""
        data-drag-over={dragOver ? 'true' : undefined}
      >
        {attachments.length > 0 && (
          <div className="yard-source-attachment-row yard-acp-attachment-strip">
            {attachments.map(att => (
              <div key={att.id} className="yard-acp-attachment-chip" title={att.name}>
                {att.kind === 'image' && att.previewUrl ? (
                  <img src={att.previewUrl} alt={att.name} className="yard-acp-attachment-thumb" />
                ) : (
                  <span className="yard-acp-attachment-file">
                    <FileText size={14} aria-hidden="true" />
                    <span>{att.name}</span>
                  </span>
                )}
                <button
                  type="button"
                  className="yard-acp-attachment-remove"
                  aria-label={`Remove ${att.name}`}
                  onClick={() => setAttachments(prev => prev.filter(item => item.id !== att.id))}
                >
                  <X size={11} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="_ComposerLayoutInput_5est5_2 flex-grow overflow-y-auto" data-composer-input="" data-rich-text-layout="">
          <textarea
            ref={textareaRef}
            className="yard-acp-composer-input text-size-chat"
            data-codex-composer="true"
            rows={1}
            placeholder={placeholder}
            value={draft}
            disabled={disabled || sending}
            onPaste={handlePaste}
            onClick={event => setCaretPos(event.currentTarget.selectionStart ?? draft.length)}
            onSelect={event => setCaretPos(event.currentTarget.selectionStart ?? draft.length)}
            onKeyUp={event => setCaretPos(event.currentTarget.selectionStart ?? draft.length)}
            onChange={event => {
              setDraft(event.target.value);
              setCaretPos(event.target.selectionStart ?? event.target.value.length);
              setMenuDismissed(false);
            }}
            onKeyDown={event => {
              if (activeMenuItems.length > 0) {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  setMenuIndex(i => (i + 1) % activeMenuItems.length);
                  return;
                }
                if (event.key === 'ArrowUp') {
                  event.preventDefault();
                  setMenuIndex(i => (i - 1 + activeMenuItems.length) % activeMenuItems.length);
                  return;
                }
                if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  const chosen = activeMenuItems[Math.min(menuIndex, activeMenuItems.length - 1)];
                  if (chosen) applySuggestion(chosen);
                  return;
                }
                if (event.key === 'Escape') {
                  event.preventDefault();
                  setMenuDismissed(true);
                  return;
                }
              } else if (activeTrigger && event.key === 'Escape') {
                event.preventDefault();
                setMenuDismissed(true);
                return;
              }
              if (event.key === 'Tab' && !event.shiftKey && !event.altKey && !event.ctrlKey && !event.metaKey
                && !event.nativeEvent.isComposing && running && canFollowUp && hasContent) {
                event.preventDefault();
                void submit(followUpMode === 'queue' ? 'steer' : 'queue');
                return;
              }
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                void submit();
              }
            }}
          />
        </div>

        <input
          ref={fileInputRef}
          type="file"
          hidden
          multiple
          accept="image/*,.txt,.md,.json,.ts,.tsx,.js,.jsx,.mjs,.py,.sh,.yaml,.yml,.toml,.csv,.log,.css,.html,.xml"
          onChange={handleFileChange}
        />

        <div className="yard-source-composer-footer">
          <ToolbarPopoverMenu
            name="Add files and more"
            placement="start"
            menuWidth={236}
            className="yard-source-add-context"
            disabled={disabled || sending}
            label={<WorkspaceIcon name="addContext" />}
          >
            {close => <>
              <button
                type="button"
                role="menuitem"
                className="yard-source-toolbar-row"
                onClick={() => { close(); fileInputRef.current?.click(); }}
              >
                <ImagePlus size={15} aria-hidden="true" />
                <span>Add images or files</span>
              </button>
              {cwd && (
                <button
                  type="button"
                  role="menuitem"
                  className="yard-source-toolbar-row"
                  onClick={() => { close(); triggerMentionFromMenu(); }}
                >
                  <AtSign size={15} aria-hidden="true" />
                  <span>Mention workspace file</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                className="yard-source-toolbar-row"
                disabled={running}
                onClick={() => { onTogglePlanMode(!planMode); close(); }}
              >
                <Compass size={15} aria-hidden="true" />
                <span>Plan mode</span>
                {planMode && <Check size={14} aria-hidden="true" />}
              </button>
              {onSync && (
                <button
                  type="button"
                  role="menuitem"
                  className="yard-source-toolbar-row"
                  disabled={syncing}
                  onClick={() => { onSync(); close(); }}
                >
                  <RefreshCw size={14} className={syncing ? 'motion-safe:animate-spin' : undefined} aria-hidden="true" />
                  <span>Sync {harnessLabel} chats</span>
                </button>
              )}
            </>}
          </ToolbarPopoverMenu>

          <ToolbarPopoverMenu
            name="Change permissions"
            placement="start"
            disabled={disabled || sending}
            label={
              <span className={permissionPolicy === 'full-access' ? 'yard-source-permission-warning' : undefined}>
                <PermissionOptionIcon tone={activePermission.tone} size={16} />
                <span>{activePermission.title}</span>
                {permissionPolicy !== 'full-access' && <ChevronDown size={12} aria-hidden="true" />}
              </span>
            }
          >
            {close => (
              <PermissionMenuList
                intro={<span>How should {harnessLabel || 'agent'} actions be approved?</span>}
                choices={ACP_PERMISSION_CHOICES}
                selectedId={permissionPolicy}
                onSelect={id => {
                  onSelectPermissionPolicy(id as AcpPermissionPolicy);
                  close();
                }}
              />
            )}
          </ToolbarPopoverMenu>

          {planMode && (
            <button
              type="button"
              className="yard-source-plan-mode"
              aria-label="Turn off plan mode"
              disabled={running || disabled}
              onClick={() => onTogglePlanMode(false)}
            >
              Plan <X size={12} aria-hidden="true" />
            </button>
          )}

          {(expandable || expanded) && (
            <button
              type="button"
              className="yard-source-composer-expand"
              aria-label={expanded ? 'Collapse text input' : 'Expand text input'}
              title={expanded ? 'Collapse text input' : 'Expand text input'}
              aria-expanded={expanded}
              onMouseDown={event => event.preventDefault()}
              onClick={() => setExpanded(v => !v)}
            >
              {expanded ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
            </button>
          )}

          <div className="yard-source-model-trigger-group">
            <ContextUsageIndicator usage={contextUsage} />
            <ToolbarPopoverMenu
              name={modelLabel + (activeEffortLabel ? ' ' + activeEffortLabel : '')}
              placement="end"
              disabled={running || disabled || (!modelChoices.length && !effortChoices.length)}
              label={
                <span>
                  <span>{modelLabel}</span>
                  {activeEffortLabel && <span className="text-tertiary">{activeEffortLabel}</span>}
                  <ChevronDown size={12} aria-hidden="true" />
                  <Brain className="yard-source-compact-model-icon" size={16} aria-hidden="true" />
                  <SlidersHorizontal className="yard-source-floating-model-icon" size={16} aria-hidden="true" />
                </span>
              }
            >
              {close => (
                <AcpModelMenuBody
                  models={modelChoices}
                  selectedModel={activeModelValue}
                  efforts={effortChoices}
                  selectedEffort={activeEffortValue}
                  effortLabels={effortLabels}
                  onSelectModel={onSelectModel}
                  onSelectEffort={onSelectThoughtLevel}
                  close={close}
                />
              )}
            </ToolbarPopoverMenu>
          </div>

          <DictationButton
            className="yard-source-dictate"
            scope={scope}
            disabled={disabled || sending}
            onText={handleDictated}
          />

          {running && !hasContent && onCancel ? (
            <button
              type="button"
              className="yard-source-send"
              aria-label="Stop generating"
              title="Stop generating"
              onClick={onCancel}
            >
              <Square size={10} fill="currentColor" aria-hidden="true" />
            </button>
          ) : !running && !hasContent && canResumeQueue && onResumeQueue ? (
            <button
              type="button"
              className="yard-source-send"
              aria-label="Resume"
              title="Resume"
              disabled={sending || disabled}
              aria-busy={sending}
              onClick={onResumeQueue}
            >
              <Play size={14} fill="currentColor" aria-hidden="true" />
            </button>
          ) : (
            <SendActionButton
              mode={followUpMode}
              running={running}
              canChooseMode={canFollowUp}
              submitType="button"
              title={running && canFollowUp ? (followUpMode === 'queue' ? 'Queue' : 'Steer') : 'Send message'}
              ariaLabel={running && canFollowUp ? (followUpMode === 'queue' ? 'Queue' : 'Steer') : 'Send message'}
              disabled={!hasContent || (running && !canFollowUp) || sending || disabled}
              busy={sending}
              onSendDefault={() => void submit()}
              onSelectMode={chosen => {
                if (running) {
                  void submit(chosen);
                } else {
                  if (chosen !== followUpMode) onSetFollowUpMode?.(chosen);
                  void submit(chosen);
                }
              }}
            />
          )}
        </div>
      </div>

      {attachError && <p className="yard-source-composer-error" role="alert">{attachError}</p>}
    </div>
  );
}
