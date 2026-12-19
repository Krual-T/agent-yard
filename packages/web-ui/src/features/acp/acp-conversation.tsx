import {
  acpDisplayRows,
  type AcpModeOption,
  type AcpModelOption,
  type AcpPermissionOption,
  type AcpSessionStateSnapshot,
  type DisplayItemEntry,
} from '@agent-yard/agent-core';
import { ArrowUp, Bot, Check, ChevronRight, RefreshCw, ShieldAlert, Square, Wrench } from 'lucide-react';
import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react';
import { MessageActions } from '../messages/message-actions.tsx';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageCopy } from '../messages/message-copy.tsx';
import { ProjectRail, type ProjectPicker } from '../composer/composer.tsx';
import {
  cancelAcpTurn,
  loadAcpSession,
  respondAcpPermission,
  sendAcpPrompt,
  setAcpMode,
  setAcpModel,
  subscribeAcpSession,
} from './acp-client.ts';
import './acp-conversation.css';

export interface AcpComposerHandle {
  focus(): void;
  appendPrompt(text: string): void;
}

export interface AcpComposerProps {
  ref?: Ref<AcpComposerHandle>;
  placeholder: string;
  running?: boolean;
  disabled?: boolean;
  models: AcpModelOption[];
  currentModelId: string | null;
  modes: AcpModeOption[];
  currentModeId: string | null;
  statusNote?: string;
  projects?: ProjectPicker;
  onSelectModel?(modelId: string): void;
  onSelectMode?(modeId: string): void;
  onSend(text: string): Promise<void>;
  onCancel?(): void;
  onSync?(): void;
  syncing?: boolean;
}

export function AcpComposer({
  ref,
  placeholder,
  running = false,
  disabled = false,
  models,
  currentModelId,
  modes,
  currentModeId,
  statusNote,
  projects,
  onSelectModel,
  onSelectMode,
  onSend,
  onCancel,
  onSync,
  syncing = false,
}: AcpComposerProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useImperativeHandle(ref, () => ({
    focus() { textareaRef.current?.focus(); },
    appendPrompt(text: string) {
      setDraft(prev => prev ? `${prev}\n${text}` : text);
      requestAnimationFrame(() => textareaRef.current?.focus());
    },
  }), []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(220, Math.max(44, el.scrollHeight))}px`;
  }, [draft]);

  const submit = useCallback(async () => {
    const text = draft.trim();
    if (!text || running || sending || disabled) return;
    setSending(true);
    setDraft('');
    try {
      await onSend(text);
    } catch {
      setDraft(text);
    } finally {
      setSending(false);
    }
  }, [draft, running, sending, disabled, onSend]);

  return (
    <div className="yard-acp-composer-wrap" data-composer-placement={projects ? 'home' : 'thread'}>
      {projects && <ProjectRail {...projects} />}
      <div className="yard-acp-composer-shell" data-composer-body="">
      <textarea
        ref={textareaRef}
        className="yard-acp-composer-input"
        rows={2}
        placeholder={placeholder}
        value={draft}
        disabled={disabled || sending}
        onChange={event => setDraft(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            void submit();
          }
        }}
      />
      <div className="yard-acp-composer-bar">
        <div className="yard-acp-composer-controls">
          <span className="yard-acp-engine-chip" title="Antigravity (ACP)">
            <Bot size={13} aria-hidden="true" />
            <span>Antigravity</span>
          </span>
          {models.length > 0 && (
            <select
              className="yard-acp-pill-select"
              aria-label="Antigravity model"
              value={currentModelId ?? ''}
              disabled={running || disabled}
              onChange={event => onSelectModel?.(event.target.value)}
            >
              {models.map(model => (
                <option key={model.modelId} value={model.modelId}>
                  {model.name}
                </option>
              ))}
            </select>
          )}
          {modes.length > 0 && (
            <select
              className="yard-acp-pill-select"
              aria-label="Antigravity mode"
              value={currentModeId ?? ''}
              disabled={running || disabled}
              onChange={event => onSelectMode?.(event.target.value)}
            >
              {modes.map(mode => (
                <option key={mode.id} value={mode.id}>
                  {mode.name}
                </option>
              ))}
            </select>
          )}
          {onSync && (
            <button
              type="button"
              className="yard-acp-sync-btn"
              title="同步 Antigravity 历史对话"
              aria-label="同步 Antigravity 历史对话"
              disabled={syncing}
              onClick={onSync}
            >
              <RefreshCw size={13} className={syncing ? 'motion-safe:animate-spin' : undefined} />
            </button>
          )}
          {statusNote && <span className="yard-acp-status-note">{statusNote}</span>}
        </div>
        <div className="yard-acp-composer-actions">
          {running && onCancel ? (
            <button
              type="button"
              className="yard-acp-stop-circle"
              aria-label="Stop"
              title="Stop"
              onClick={onCancel}
            >
              <Square size={12} fill="currentColor" />
            </button>
          ) : (
            <button
              type="button"
              className="yard-acp-send-circle"
              aria-label="Send message"
              title="Send message"
              disabled={!draft.trim() || sending || disabled}
              onClick={() => void submit()}
            >
              <ArrowUp size={16} strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}

function workSummaryLabel(entries: DisplayItemEntry[]) {
  const tools = entries.filter(e => e.item.type === 'mcpToolCall');
  const runningTool = tools.find(e => (e.item as Record<string, unknown>).status === 'inProgress');
  if (runningTool) {
    return `正在执行: ${String((runningTool.item as Record<string, unknown>).tool ?? 'Tool')}`;
  }
  const parts: string[] = [];
  if (tools.length > 0) parts.push(`${tools.length} 次工具调用`);
  const thoughts = entries.filter(e => e.item.type === 'reasoning').length;
  if (thoughts > 0) parts.push(`${thoughts} 段思考`);
  const notes = entries.filter(e => e.item.type === 'agentMessage').length;
  if (notes > 0) parts.push(`${notes} 条过程说明`);
  return parts.length > 0 ? `Work · ${parts.join(' · ')}` : `Work (${entries.length})`;
}

function WorkSection({ entries, defaultOpen }: { entries: DisplayItemEntry[]; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="yard-acp-work" data-open={open ? '' : undefined}>
      <button type="button" className="yard-acp-work-toggle" onClick={() => setOpen(v => !v)}>
        <ChevronRight size={14} className="yard-acp-chevron" />
        <Wrench size={13} />
        <span>{workSummaryLabel(entries)}</span>
      </button>
      {open && (
        <div className="yard-acp-work-body">
          {entries.map(entry => {
            const raw = entry.item as Record<string, unknown>;
            if (entry.item.type === 'reasoning') {
              const text = Array.isArray(raw.content) ? String(raw.content[0] ?? '') : entry.displayText;
              return (
                <div key={entry.item.id} className="yard-acp-work-item yard-acp-thought">
                  <div className="yard-acp-work-item-title">思考过程</div>
                  <pre>{text}</pre>
                </div>
              );
            }
            if (entry.item.type === 'mcpToolCall') {
              const status = String(raw.status ?? 'inProgress');
              const resultObj = raw.result as { content?: Array<{ text?: string }> } | null | undefined;
              const output = resultObj?.content?.[0]?.text ?? '';
              return (
                <div key={entry.item.id} className="yard-acp-work-item yard-acp-tool" data-status={status}>
                  <div className="yard-acp-work-item-title">
                    <span>{String(raw.tool ?? 'Tool')}</span>
                    <span className="yard-acp-badge">{status}</span>
                  </div>
                  {output && <pre>{output.slice(0, 2000)}</pre>}
                </div>
              );
            }
            if (entry.item.type === 'agentMessage') {
              return (
                <div key={entry.item.id} className="yard-acp-work-item yard-acp-note">
                  <MessageBody text={entry.displayText} />
                </div>
              );
            }
            return null;
          })}
        </div>
      )}
    </div>
  );
}

export interface AcpConversationProps {
  sessionId: string;
  cwd?: string;
  composerRef?: Ref<AcpComposerHandle>;
  onSnapshot?(snapshot: AcpSessionStateSnapshot): void;
  onError?(message: string | undefined): void;
}

export function AcpConversation({ sessionId, cwd, composerRef, onSnapshot, onError }: AcpConversationProps) {
  const [session, setSession] = useState<AcpSessionStateSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [localError, setLocalError] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);
  const onSnapshotRef = useRef(onSnapshot);
  const onErrorRef = useRef(onError);
  onSnapshotRef.current = onSnapshot;
  onErrorRef.current = onError;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLocalError(undefined);
    onErrorRef.current?.(undefined);

    void loadAcpSession(sessionId, cwd).then(loaded => {
      if (!active) return;
      setSession(loaded);
      onSnapshotRef.current?.(loaded);
      setLoading(false);
    }, cause => {
      if (!active) return;
      const message = cause instanceof Error ? cause.message : String(cause);
      setLocalError(message);
      onErrorRef.current?.(message);
      setLoading(false);
    });

    const unsubscribe = subscribeAcpSession(sessionId, payload => {
      if (!active) return;
      if (payload.type === 'snapshot') {
        setSession(payload.session);
        onSnapshotRef.current?.(payload.session);
        setLoading(false);
        return;
      }
      if (payload.type === 'event') {
        const event = payload.event;
        setSession(prev => {
          if (!prev || prev.sessionId !== payload.sessionId) return prev;
          const nextEvents = [...prev.events, event];
          let nextPerms = prev.pendingPermissions;
          if (event.kind === 'permission_request') {
            if (event.resolvedOptionId) {
              nextPerms = prev.pendingPermissions.filter(p => p.requestId !== event.requestId);
            } else {
              nextPerms = [...prev.pendingPermissions.filter(p => p.requestId !== event.requestId), event];
            }
          }
          const updated = { ...prev, events: nextEvents, pendingPermissions: nextPerms };
          onSnapshotRef.current?.(updated);
          return updated;
        });
        return;
      }
      if (payload.type === 'meta') {
        setSession(prev => {
          if (!prev || prev.sessionId !== payload.sessionId) return prev;
          const updated = {
            ...prev,
            running: payload.running,
            currentModelId: payload.currentModelId,
            currentModeId: payload.currentModeId,
            title: payload.title,
          };
          onSnapshotRef.current?.(updated);
          return updated;
        });
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [sessionId, cwd]);

  const rows = useMemo(
    () => (session ? acpDisplayRows(session.events, { streaming: session.running }) : []),
    [session],
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [session?.events.length, session?.running]);

  const handleSend = useCallback(async (text: string) => {
    setLocalError(undefined);
    onErrorRef.current?.(undefined);
    try {
      await sendAcpPrompt(sessionId, text);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setLocalError(message);
      onErrorRef.current?.(message);
      throw cause;
    }
  }, [sessionId]);

  const handleCancel = useCallback(() => {
    void cancelAcpTurn(sessionId).catch(cause => {
      const message = cause instanceof Error ? cause.message : String(cause);
      setLocalError(message);
      onErrorRef.current?.(message);
    });
  }, [sessionId]);

  const handleModel = useCallback((modelId: string) => {
    void setAcpModel(sessionId, modelId).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, cause => {
      const message = cause instanceof Error ? cause.message : String(cause);
      setLocalError(message);
      onErrorRef.current?.(message);
    });
  }, [sessionId]);

  const handleMode = useCallback((modeId: string) => {
    void setAcpMode(sessionId, modeId).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, cause => {
      const message = cause instanceof Error ? cause.message : String(cause);
      setLocalError(message);
      onErrorRef.current?.(message);
    });
  }, [sessionId]);

  const handlePermission = useCallback((requestId: string, optionId: string | null) => {
    void respondAcpPermission(sessionId, requestId, optionId).catch(cause => {
      const message = cause instanceof Error ? cause.message : String(cause);
      setLocalError(message);
      onErrorRef.current?.(message);
    });
  }, [sessionId]);

  return (
    <>
      <div className="yard-source-transcript overflow-y-auto" role="region" aria-label="Antigravity conversation">
        <div className="yard-source-transcript-content">
          {localError && <div className="yard-acp-error-banner" role="alert">{localError}</div>}

          {loading && !session && (
            <div className="yard-acp-loading-state">正在加载 Antigravity 对话…</div>
          )}

          {session && rows.length === 0 && !session.running && (
            <div className="yard-acp-loading-state">已连接 Antigravity，发送消息即可开始。</div>
          )}

          {rows.map((row, rowIdx) => {
            if (row.kind === 'work-section' && row.workEntries) {
              return <WorkSection key={row.key} entries={row.workEntries} defaultOpen={!!session?.running} />;
            }
            const entry = row.entry;
            if (!entry) return null;
            const raw = entry.item as unknown as Record<string, unknown>;
            if (entry.item.type === 'userMessage') {
              const parts = Array.isArray(raw.content) ? (raw.content as Array<{ text?: string }>) : [];
              const text = parts.map(p => p.text ?? '').join('\n');
              return (
                <div key={row.key} className="yard-source-user-turn">
                  <h4 className="sr-only">You said:</h4>
                  <div className="yard-source-user-message bg-user-message text-user-message rounded-2xl _bubble_168sz_1" data-user-message-bubble="true">
                    <MessageBody text={text} user />
                  </div>
                  <MessageActions>
                    {text && <MessageCopy label="Copy message" text={text} messageAction />}
                  </MessageActions>
                </div>
              );
            }
            if (entry.item.type === 'agentMessage') {
              const streaming = !!session?.running && rowIdx === rows.length - 1;
              return (
                <article key={row.key} className="yard-source-agent-message">
                  <h4 className="sr-only">Antigravity said:</h4>
                  <MessageBody text={entry.displayText} normalized streaming={streaming} />
                  {!streaming && (
                    <MessageActions>
                      <MessageCopy label="Copy" text={entry.displayText} messageAction />
                    </MessageActions>
                  )}
                </article>
              );
            }
            if (raw.type === 'todo-list' && Array.isArray(raw.plan)) {
              const steps = raw.plan as Array<{ step?: string; status?: string }>;
              return (
                <div key={row.key} className="yard-acp-plan">
                  <div className="yard-acp-plan-title">Plan</div>
                  <ul>
                    {steps.map((step, idx) => (
                      <li key={idx} data-status={step.status}>
                        <span className="yard-acp-plan-check">
                          {step.status === 'completed' ? <Check size={12} /> : '•'}
                        </span>
                        <span>{step.step}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            }
            if (raw.type === 'permissionRequest') {
              const requestId = String(raw.requestId ?? '');
              const title = String(raw.title ?? 'Permission requested');
              const options = Array.isArray(raw.options) ? (raw.options as AcpPermissionOption[]) : [];
              const resolvedLabel = typeof raw.resolvedLabel === 'string' ? raw.resolvedLabel : null;
              return (
                <div key={row.key} className="yard-acp-permission" role="region" aria-label="Permission request">
                  <div className="yard-acp-permission-head">
                    <ShieldAlert size={15} />
                    <strong>{title}</strong>
                  </div>
                  {raw.rawInput !== undefined && (
                    <pre className="yard-acp-permission-input">
                      {typeof raw.rawInput === 'string' ? raw.rawInput : JSON.stringify(raw.rawInput, null, 2)}
                    </pre>
                  )}
                  {resolvedLabel ? (
                    <div className="yard-acp-status-note">已处理：{resolvedLabel}</div>
                  ) : (
                    <div className="yard-acp-permission-actions">
                      {options.map(opt => (
                        <button
                          key={opt.optionId}
                          type="button"
                          className={opt.kind?.startsWith('allow') ? 'yard-acp-perm-allow' : 'yard-acp-perm-btn'}
                          onClick={() => handlePermission(requestId, opt.optionId)}
                        >
                          {opt.name}
                        </button>
                      ))}
                      <button
                        type="button"
                        className="yard-acp-perm-btn"
                        onClick={() => handlePermission(requestId, null)}
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              );
            }
            if (raw.type === 'error') {
              return (
                <div key={row.key} className="yard-acp-error-banner" role="alert">
                  {String(raw.message ?? 'Error')}
                </div>
              );
            }
            return null;
          })}

          {session?.running && (
            <div className="yard-acp-working-indicator">
              <span className="yard-acp-pulse-dot" />
              <span>Antigravity 正在思考与执行…</span>
            </div>
          )}

          <div ref={endRef} />
        </div>
      </div>

      <div className="yard-source-composer">
        <AcpComposer
          ref={composerRef}
          placeholder={session?.running ? 'Antigravity 正在执行…' : '向 Antigravity 发送消息（Enter 发送，Shift+Enter 换行）'}
          running={session?.running ?? false}
          disabled={!session}
          models={session?.models ?? []}
          currentModelId={session?.currentModelId ?? null}
          modes={session?.modes ?? []}
          currentModeId={session?.currentModeId ?? null}
          onSelectModel={handleModel}
          onSelectMode={handleMode}
          onSend={handleSend}
          onCancel={handleCancel}
        />
      </div>
    </>
  );
}
