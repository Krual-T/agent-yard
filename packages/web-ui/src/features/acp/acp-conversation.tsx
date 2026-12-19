import {
  acpDisplayRows,
  type AcpPermissionOption,
  type AcpPermissionPolicy,
  type AcpPromptAttachment,
  type AcpSessionStateSnapshot,
  type DisplayItemEntry,
} from '@agent-yard/agent-core';
import { Check, ChevronRight, FileText, ShieldAlert, Wrench } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from 'react';
import { MessageActions } from '../messages/message-actions.tsx';
import { MessageBody } from '../messages/message-body.tsx';
import { MessageCopy } from '../messages/message-copy.tsx';
import {
  cancelAcpTurn,
  loadAcpSession,
  respondAcpPermission,
  sendAcpPrompt,
  setAcpConfigOption,
  setAcpModel,
  setAcpPermissionPolicy,
  setAcpPlanMode,
  subscribeAcpSession,
} from './acp-client.ts';
import { AcpComposer, type AcpComposerHandle } from './acp-composer.tsx';
import './acp-conversation.css';

export { AcpComposer, type AcpComposerHandle, type AcpComposerProps } from './acp-composer.tsx';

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
            const raw = entry.item as unknown as Record<string, unknown>;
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
          if (event.kind === 'permission_request' && !event.autoApproved) {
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
          const updated: AcpSessionStateSnapshot = {
            ...prev,
            running: payload.running,
            currentModelId: payload.currentModelId,
            currentModeId: payload.currentModeId,
            title: payload.title,
            permissionPolicy: payload.permissionPolicy,
            planMode: payload.planMode,
            configOptions: payload.configOptions,
            commands: payload.commands,
            usage: payload.usage,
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

  const reportError = useCallback((cause: unknown) => {
    const message = cause instanceof Error ? cause.message : String(cause);
    setLocalError(message);
    onErrorRef.current?.(message);
  }, []);

  const handleSend = useCallback(async (text: string, attachments: AcpPromptAttachment[]) => {
    setLocalError(undefined);
    onErrorRef.current?.(undefined);
    try {
      await sendAcpPrompt(sessionId, text, attachments);
    } catch (cause) {
      reportError(cause);
      throw cause;
    }
  }, [sessionId, reportError]);

  const handleCancel = useCallback(() => {
    void cancelAcpTurn(sessionId).catch(reportError);
  }, [sessionId, reportError]);

  const handleSelectModel = useCallback((modelValue: string) => {
    const hasConfigModel = session?.configOptions.some(o => o.id === 'model' || o.category === 'model');
    const op = hasConfigModel
      ? setAcpConfigOption(sessionId, 'model', modelValue)
      : setAcpModel(sessionId, modelValue);
    void op.then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, session?.configOptions, reportError]);

  const handleSelectThoughtLevel = useCallback((level: string) => {
    void setAcpConfigOption(sessionId, 'thought_level', level).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handleSelectPermissionPolicy = useCallback((policy: AcpPermissionPolicy) => {
    void setAcpPermissionPolicy(sessionId, policy).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handleTogglePlanMode = useCallback((enabled: boolean) => {
    void setAcpPlanMode(sessionId, enabled).then(updated => {
      setSession(updated);
      onSnapshotRef.current?.(updated);
    }, reportError);
  }, [sessionId, reportError]);

  const handlePermission = useCallback((requestId: string, optionId: string | null) => {
    void respondAcpPermission(sessionId, requestId, optionId).catch(reportError);
  }, [sessionId, reportError]);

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
              const acpAttachments = Array.isArray(raw.acpAttachments)
                ? (raw.acpAttachments as Array<{ kind: 'image' | 'text'; name: string; mimeType: string; dataUrl?: string }>)
                : [];
              const images = acpAttachments.filter(a => a.kind === 'image' && a.dataUrl);
              const textFiles = acpAttachments.filter(a => a.kind === 'text');
              return (
                <div key={row.key} className="yard-source-user-turn">
                  <h4 className="sr-only">You said:</h4>
                  {images.length > 0 && (
                    <div className="yard-acp-user-images">
                      {images.map((img, i) => (
                        <img key={i} src={img.dataUrl} alt={img.name} className="yard-acp-user-image" />
                      ))}
                    </div>
                  )}
                  {(text || textFiles.length > 0) && (
                    <div className="yard-source-user-message bg-user-message text-user-message rounded-2xl _bubble_168sz_1" data-user-message-bubble="true">
                      {textFiles.length > 0 && (
                        <div className="yard-acp-user-files">
                          {textFiles.map((file, i) => (
                            <span key={i} className="yard-acp-user-file-pill">
                              <FileText size={13} aria-hidden="true" />
                              <span>{file.name}</span>
                            </span>
                          ))}
                        </div>
                      )}
                      {text && <MessageBody text={text} user />}
                    </div>
                  )}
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
          scope={`acp:${sessionId}`}
          placeholder={session?.running ? 'Antigravity is working…' : 'Work with Antigravity'}
          running={session?.running ?? false}
          disabled={!session}
          configOptions={session?.configOptions ?? []}
          fallbackModels={session?.models ?? []}
          fallbackModelId={session?.currentModelId ?? null}
          permissionPolicy={session?.permissionPolicy ?? 'ask'}
          planMode={session?.planMode ?? false}
          commands={session?.commands ?? []}
          usage={session?.usage ?? null}
          onSelectModel={handleSelectModel}
          onSelectThoughtLevel={handleSelectThoughtLevel}
          onSelectPermissionPolicy={handleSelectPermissionPolicy}
          onTogglePlanMode={handleTogglePlanMode}
          onSend={handleSend}
          onCancel={handleCancel}
        />
      </div>
    </>
  );
}
