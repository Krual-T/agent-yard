import {
  acpDisplayRows,
  type AcpPermissionOption,
  type AcpSessionInfo,
  type AcpSessionStateSnapshot,
  type DisplayItemEntry,
} from '@agent-yard/agent-core';
import { Bot, Check, ChevronRight, FolderOpen, Plus, RefreshCw, SendHorizontal, ShieldAlert, Square, Wrench } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MessageBody } from '../messages/message-body.tsx';
import {
  cancelAcpTurn,
  createAcpSession,
  fetchAcpSessions,
  fetchAcpStatus,
  loadAcpSession,
  respondAcpPermission,
  sendAcpPrompt,
  setAcpMode,
  setAcpModel,
  subscribeAcpSession,
  type AcpStatusResponse,
} from './acp-client.ts';
import './acp-page.css';

interface ProjectOption {
  id: string;
  label: string;
  hostId: string;
}

interface AcpPageProps {
  route?: string;
  navigate?: (route: string) => void;
  projects?: ProjectOption[];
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

export default function AcpPage(_props: AcpPageProps) {
  const [status, setStatus] = useState<AcpStatusResponse | null>(null);
  const [cwd, setCwd] = useState('');
  const [sessions, setSessions] = useState<AcpSessionInfo[]>([]);
  const [listWarning, setListWarning] = useState<string>();
  const [active, setActive] = useState<AcpSessionStateSnapshot | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const listEndRef = useRef<HTMLDivElement>(null);

  const projectRoots = status?.projectRoots ?? [];

  const refreshStatusAndSessions = useCallback(async (targetCwd?: string) => {
    try {
      const nextStatus = await fetchAcpStatus();
      setStatus(nextStatus);
      const effectiveCwd = (targetCwd && targetCwd.startsWith('/'))
        ? targetCwd
        : (cwd && cwd.startsWith('/') ? cwd : nextStatus.defaultCwd);
      if (effectiveCwd && effectiveCwd !== cwd) setCwd(effectiveCwd);
      if (nextStatus.available) {
        const res = await fetchAcpSessions(effectiveCwd || undefined);
        setSessions(res.sessions);
        setListWarning(res.warning);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [cwd]);

  useEffect(() => {
    void refreshStatusAndSessions();
  }, []);

  const activeSessionId = active?.sessionId;
  useEffect(() => {
    if (!activeSessionId) return;
    return subscribeAcpSession(activeSessionId, payload => {
      if (payload.type === 'snapshot') {
        setActive(payload.session);
      } else if (payload.type === 'event') {
        setActive(prev => prev && prev.sessionId === payload.sessionId
          ? { ...prev, events: [...prev.events, payload.event] }
          : prev);
      } else if (payload.type === 'meta') {
        setActive(prev => prev && prev.sessionId === payload.sessionId
          ? {
            ...prev,
            running: payload.running,
            currentModelId: payload.currentModelId,
            currentModeId: payload.currentModeId,
            title: payload.title,
          }
          : prev);
        setSessions(prev => prev.map(item => item.sessionId === payload.sessionId
          ? { ...item, title: payload.title }
          : item));
      }
    });
  }, [activeSessionId]);

  const rows = useMemo(
    () => (active ? acpDisplayRows(active.events, { streaming: active.running }) : []),
    [active],
  );

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: 'end' });
  }, [rows.length, active?.events.length]);

  async function handleNewSession() {
    setBusy(true);
    setError(undefined);
    try {
      const targetCwd = cwd.trim() || status?.defaultCwd;
      const created = await createAcpSession(targetCwd);
      setActive(created);
      setSessions(prev => [{ sessionId: created.sessionId, cwd: created.cwd, title: created.title, updatedAt: new Date().toISOString() }, ...prev.filter(s => s.sessionId !== created.sessionId)]);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSelectSession(item: AcpSessionInfo) {
    setBusy(true);
    setError(undefined);
    try {
      const loaded = await loadAcpSession(item.sessionId, item.cwd || cwd || status?.defaultCwd);
      setActive(loaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleSend() {
    const text = draft.trim();
    if (!text) return;
    setError(undefined);
    try {
      let target = active;
      if (!target) {
        setBusy(true);
        target = await createAcpSession(cwd.trim() || status?.defaultCwd);
        setActive(target);
        setSessions(prev => [{ sessionId: target!.sessionId, cwd: target!.cwd, title: text.slice(0, 60), updatedAt: new Date().toISOString() }, ...prev]);
        setBusy(false);
      }
      setDraft('');
      await sendAcpPrompt(target.sessionId, text);
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handleCancel() {
    if (!active) return;
    try {
      await cancelAcpTurn(active.sessionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function handlePermission(requestId: string, optionId: string | null) {
    if (!active) return;
    try {
      await respondAcpPermission(active.sessionId, requestId, optionId);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="yard-acp-page">
      <aside className="yard-acp-sidebar">
        <div className="yard-acp-sidebar-head">
          <div className="yard-acp-brand">
            <Bot size={18} />
            <div>
              <div className="yard-acp-title">Antigravity (ACP)</div>
              <div className="yard-acp-subtitle">
                {status === null ? '检测中…'
                  : status.available ? `${status.agentInfo?.name ?? 'ACP'} ${status.agentInfo?.version ?? ''}`.trim()
                    : '未就绪'}
              </div>
            </div>
          </div>
          <button type="button" className="yard-acp-icon-btn" title="刷新会话" onClick={() => void refreshStatusAndSessions(cwd)}>
            <RefreshCw size={15} />
          </button>
        </div>

        <div className="yard-acp-cwd-box">
          <label className="yard-acp-label"><FolderOpen size={13} /> 工作目录</label>
          {projectRoots.length > 0 && (
            <select
              className="yard-acp-select"
              value={projectRoots.includes(cwd) ? cwd : ''}
              onChange={e => {
                if (e.target.value) {
                  setCwd(e.target.value);
                  void refreshStatusAndSessions(e.target.value);
                }
              }}
            >
              <option value="">选择本地项目…</option>
              {projectRoots.map(root => (
                <option key={root} value={root}>{root.split('/').filter(Boolean).pop() || root}</option>
              ))}
            </select>
          )}
          <input
            className="yard-acp-input"
            value={cwd}
            onChange={e => setCwd(e.target.value)}
            placeholder={status?.defaultCwd || '/path/to/workspace'}
          />
          <button type="button" className="yard-acp-primary-btn" disabled={busy || status?.available === false} onClick={() => void handleNewSession()}>
            <Plus size={15} /> 新建对话
          </button>
        </div>

        {status?.error && <div className="yard-acp-alert">{status.error}</div>}
        {listWarning && <div className="yard-acp-hint">历史列表提示：{listWarning}</div>}

        <div className="yard-acp-session-list">
          {sessions.length === 0
            ? <div className="yard-acp-empty-list">暂无会话，点击上方「新建对话」开始</div>
            : sessions.map(item => (
              <button
                key={item.sessionId}
                type="button"
                className="yard-acp-session-row"
                data-active={active?.sessionId === item.sessionId ? '' : undefined}
                onClick={() => void handleSelectSession(item)}
              >
                <span className="yard-acp-session-title">{item.title || item.sessionId.slice(0, 12)}</span>
                {item.cwd && <span className="yard-acp-session-cwd">{item.cwd.split('/').pop()}</span>}
              </button>
            ))}
        </div>
      </aside>

      <section className="yard-acp-main">
        <header className="yard-acp-header">
          <div className="yard-acp-header-info">
            <h1>{active?.title || 'Antigravity 对话'}</h1>
            {active?.cwd && <span className="yard-acp-header-cwd">{active.cwd}</span>}
          </div>
          <div className="yard-acp-header-controls">
            {active && active.models.length > 0 && (
              <select
                className="yard-acp-select"
                aria-label="选择模型"
                value={active.currentModelId ?? ''}
                onChange={e => void setAcpModel(active.sessionId, e.target.value).then(setActive).catch(err => setError(String(err)))}
              >
                {active.models.map(m => <option key={m.modelId} value={m.modelId}>{m.name}</option>)}
              </select>
            )}
            {active && active.modes.length > 0 && (
              <select
                className="yard-acp-select"
                aria-label="选择模式"
                value={active.currentModeId ?? ''}
                onChange={e => void setAcpMode(active.sessionId, e.target.value).then(setActive).catch(err => setError(String(err)))}
              >
                {active.modes.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            )}
          </div>
        </header>

        {error && <div className="yard-acp-alert" role="alert">{error}</div>}

        <div className="yard-acp-transcript">
          {!active || rows.length === 0 ? (
            <div className="yard-acp-welcome">
              <Bot size={28} />
              <p>通过标准 ACP 协议直连本机 <code>agy acp</code>。</p>
              <p className="yard-acp-welcome-sub">复用 Yard 的 Markdown 渲染与 <code>bubble / work / final / keep</code> 折叠管线。</p>
            </div>
          ) : (
            rows.map(row => {
              if (row.kind === 'work-section' && row.workEntries) {
                return <WorkSection key={row.key} entries={row.workEntries} defaultOpen={Boolean(active.running)} />;
              }
              const entry = row.entry;
              if (!entry) return null;
              const raw = entry.item as Record<string, unknown>;

              if (entry.item.type === 'userMessage') {
                return (
                  <div key={row.key} className="yard-acp-row yard-acp-user">
                    <div className="yard-acp-bubble">
                      <MessageBody text={entry.displayText} user />
                    </div>
                  </div>
                );
              }

              if (entry.item.type === 'agentMessage') {
                return (
                  <div key={row.key} className="yard-acp-row yard-acp-assistant">
                    <MessageBody text={entry.displayText} streaming={active.running} />
                  </div>
                );
              }

              if (entry.item.type === 'todo-list') {
                const plan = Array.isArray(raw.plan) ? raw.plan as Array<{ step: string; status: string }> : [];
                return (
                  <div key={row.key} className="yard-acp-card yard-acp-plan">
                    <div className="yard-acp-card-title">执行计划</div>
                    <ul>
                      {plan.map((step, idx) => (
                        <li key={idx} data-status={step.status}>
                          <span className="yard-acp-step-dot" />
                          <span>{step.step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }

              if (entry.item.type === 'permissionRequest') {
                const requestId = String(raw.requestId ?? '');
                const options = Array.isArray(raw.options) ? raw.options as AcpPermissionOption[] : [];
                const resolvedLabel = typeof raw.resolvedLabel === 'string' ? raw.resolvedLabel : null;
                return (
                  <div key={row.key} className="yard-acp-card yard-acp-permission">
                    <div className="yard-acp-card-title">
                      <ShieldAlert size={15} />
                      <span>{String(raw.title ?? '需要权限确认')}</span>
                    </div>
                    {resolvedLabel ? (
                      <div className="yard-acp-permission-resolved"><Check size={14} /> 已选择：{resolvedLabel}</div>
                    ) : (
                      <div className="yard-acp-permission-actions">
                        {options.map(opt => (
                          <button key={opt.optionId} type="button" onClick={() => void handlePermission(requestId, opt.optionId)}>
                            {opt.name}
                          </button>
                        ))}
                        <button type="button" className="yard-acp-btn-ghost" onClick={() => void handlePermission(requestId, null)}>
                          取消
                        </button>
                      </div>
                    )}
                  </div>
                );
              }

              if (entry.item.type === 'error') {
                return (
                  <div key={row.key} className="yard-acp-alert" role="alert">
                    {String(raw.message ?? 'Unknown error')}
                  </div>
                );
              }

              return null;
            })
          )}
          <div ref={listEndRef} />
        </div>

        <form className="yard-acp-composer" onSubmit={e => { e.preventDefault(); void handleSend(); }}>
          <textarea
            className="yard-acp-textarea"
            rows={2}
            value={draft}
            placeholder="给 Antigravity 发消息…（Enter 发送，Shift+Enter 换行）"
            disabled={busy || status?.available === false}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                if (!active?.running) void handleSend();
              }
            }}
          />
          <div className="yard-acp-composer-actions">
            {active?.running ? (
              <button type="button" className="yard-acp-stop-btn" onClick={() => void handleCancel()}>
                <Square size={14} /> 停止
              </button>
            ) : (
              <button type="submit" className="yard-acp-send-btn" disabled={!draft.trim() || busy || status?.available === false}>
                <SendHorizontal size={15} /> 发送
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
}
