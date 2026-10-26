import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

interface Question {
  id: string;
  question: string;
  options?: { label: string; description?: string }[];
  isOther?: boolean;
  isSecret?: boolean;
}
interface PermissionPath {
  type: string;
  path?: string;
  pattern?: string;
  value?: { kind: string; path?: string; subpath?: string };
}
interface Permissions {
  network?: { enabled?: boolean };
  fileSystem?: { entries?: { access: string; path: PermissionPath }[]; read?: string[]; write?: string[] };
}
interface PendingRequest {
  id: string | number;
  method: string;
  params?: { questions?: Question[]; reason?: string; permissions?: Permissions; command?: string; cwd?: string; grantRoot?: string };
}
type Answer = { answers: Record<string, { answers: string[] }> } | { decision: 'accept' | 'decline'; scope?: 'turn' | 'session' };
interface ReceiptState { busy: boolean; uncertain: boolean; error: string }
interface RequestReceipt {
  pending: () => boolean;
  update: (state: Partial<ReceiptState>) => void;
}
interface RequestsSnapshot { scope: string; requests: PendingRequest[]; waiting: boolean; files: Record<string, string>; synced: boolean }
type QuestionDrafts = Record<string, { choice?: string; text?: string }>;
interface Receipt { state: ReceiptState; controller: RequestReceipt; drafts: QuestionDrafts }

export function permissionRequestText(permissions: Permissions = {}) {
  const lines: string[] = [];
  if (permissions.network) lines.push(permissions.network.enabled === false ? '网络访问：关闭' : '网络访问');
  const special: Record<string, string> = { root: '/', minimal: '最小系统目录', project_roots: '项目目录', tmpdir: '系统临时目录', slash_tmp: '/tmp' };
  const pathText = (path: PermissionPath) => path?.type === 'path' ? path.path : path?.type === 'glob_pattern' ? path.pattern
    : path?.type === 'special' && path.value ? (special[path.value.kind] ?? path.value.path ?? path.value.kind)
      + (path.value.subpath ? '/' + path.value.subpath : '') : JSON.stringify(path);
  const accessNames: Record<string, string> = { read: '读取', write: '写入', deny: '禁止' };
  for (const entry of permissions.fileSystem?.entries || []) lines.push(`${accessNames[entry.access] || entry.access}：${pathText(entry.path)}`);
  for (const access of ['read', 'write'] as const) for (const path of permissions.fileSystem?.[access] || []) lines.push(`${access === 'read' ? '读取' : '写入'}：${path}`);
  return lines.join('\n');
}

function RequestCard({ request, receipt, available, paths, onAnswer }: { request: PendingRequest; receipt: Receipt; available: boolean; paths?: string;
  onAnswer: (request: PendingRequest, result: Answer, receipt: RequestReceipt) => void }) {
  const [drafts, setDrafts] = useState<QuestionDrafts>(receipt.drafts);
  const [validation, setValidation] = useState(''), composing = useRef(false);
  const params = request.params || {}, { busy, uncertain, error } = receipt.state, disabled = !available || busy || uncertain;
  const isInput = request.method === 'item/tool/requestUserInput' || request.method === 'tool/requestUserInput';
  const isCommand = request.method === 'item/commandExecution/requestApproval', isFile = request.method === 'item/fileChange/requestApproval';
  const isPermission = request.method === 'item/permissions/requestApproval';
  function edit(id: string, patch: { choice?: string; text?: string }) {
    const next = { ...drafts, [id]: { ...drafts[id], ...patch } };
    receipt.drafts = next; setDrafts(next); setValidation('');
  }
  function submit() {
    if (!isInput || disabled || composing.current) return;
    const answers: Record<string, { answers: string[] }> = {};
    for (const question of params.questions || []) {
      const draft = drafts[question.id] || {};
      const text = draft.choice !== undefined && draft.choice !== 'other' ? question.options?.[Number(draft.choice)]?.label : draft.text?.trim();
      if (!text) { setValidation('请回答每一个问题。'); return; }
      answers[question.id] = { answers: [text] };
    }
    onAnswer(request, { answers }, receipt.controller);
  }
  return <form className={`request${isPermission ? ' request-permissions' : ''}`} data-request-id={String(request.id)}
    data-busy={String(busy)} data-uncertain={String(uncertain)} aria-busy={busy}
    onSubmit={event => { event.preventDefault(); submit(); }}
    onCompositionStart={() => { composing.current = true; }} onCompositionEnd={() => { composing.current = false; }}
    onKeyDown={event => { if (event.key === 'Enter' && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault(); }}>
    <h2>{isInput ? '需要你补充' : isCommand ? '允许执行这个命令？' : isFile ? '允许修改这些文件？' : isPermission ? '允许这些额外权限？' : '暂未支持的请求'}</h2>
    {isInput ? (params.questions || []).map((question, index) => {
      const options = question.options || [], draft = drafts[question.id] || {};
      return <fieldset key={question.id} className="question"><legend>{question.question}</legend>
        {options.map((option, optionIndex) => <label key={optionIndex} className="question-option">
          <input type="radio" name={`question_${index}`} value={String(optionIndex)} required checked={draft.choice === String(optionIndex)}
            onChange={() => edit(question.id, { choice: String(optionIndex) })} />
          <span>{option.label}{option.description ? <small>{option.description}</small> : null}</span>
        </label>)}
        {!options.length || question.isOther ? <label className="question-other">
          {options.length ? <input type="radio" name={`question_${index}`} value="other" required checked={draft.choice === 'other'}
            onChange={() => edit(question.id, { choice: 'other' })} /> : null}
          <input type={question.isSecret ? 'password' : 'text'} name={`answer_${index}`} autoComplete="off" required={!options.length}
            placeholder={options.length ? '填写其他答案' : '填写答案'} aria-label={question.question} value={draft.text || ''}
            onChange={event => edit(question.id, { text: event.currentTarget.value, ...(options.length ? { choice: 'other' } : {}) })} />
        </label> : null}
      </fieldset>;
    }) : isPermission || isCommand || isFile ? <>
      {params.reason ? <p>{params.reason}</p> : null}
      {isPermission ? <>
        {permissionRequestText(params.permissions) ? <pre>{permissionRequestText(params.permissions)}</pre> : null}
        {params.cwd ? <p className="tool-meta">{params.cwd}</p> : null}
        <details><summary>权限详情</summary><pre>{JSON.stringify(params.permissions, null, 2)}</pre></details>
      </> : <>
        {params.command ? <pre>{params.command}</pre> : null}
        {params.cwd || params.grantRoot ? <p className="tool-meta">{params.cwd || params.grantRoot}</p> : null}
        {isFile && paths ? <pre>{paths}</pre> : null}
      </>}
    </> : <p>此请求需要其他客户端处理：{request.method}</p>}
    <p className="request-error" role="alert">{error || validation}</p>
    <div className="request-actions">
      {isCommand || isFile ? <>
        <button type="button" className="button" disabled={disabled} onClick={() => onAnswer(request, { decision: 'decline' }, receipt.controller)}>拒绝</button>
        <button type="button" className="button dark" disabled={disabled} onClick={() => onAnswer(request, { decision: 'accept' }, receipt.controller)}>允许这次</button>
      </> : isPermission ? <>
        <button type="button" className="button" disabled={disabled} onClick={() => onAnswer(request, { decision: 'decline', scope: 'turn' }, receipt.controller)}>拒绝</button>
        <button type="button" className="button dark" disabled={disabled} onClick={() => onAnswer(request, { decision: 'accept', scope: 'turn' }, receipt.controller)}>允许本轮</button>
        <button type="button" className="button dark" disabled={disabled} onClick={() => onAnswer(request, { decision: 'accept', scope: 'session' }, receipt.controller)}>允许本对话</button>
      </> : isInput ? <button type="submit" className="button dark" disabled={disabled}>发送回答</button> : null}
    </div>
  </form>;
}

export function createRequestsView(element: HTMLDivElement, { onAnswer }: {
  onAnswer: (request: PendingRequest, result: Answer, receipt: RequestReceipt) => void;
}) {
  const root = createRoot(element), receipts = new Map<string, Map<string, Receipt>>();
  let snapshot: RequestsSnapshot = { scope: '', requests: [], waiting: false, files: {}, synced: false }, available = false, disposed = false;
  function receiptFor(scope: string, id: string) {
    let entries = receipts.get(scope);
    if (!entries) receipts.set(scope, entries = new Map());
    let receipt = entries.get(id);
    if (!receipt) {
      const entry: Receipt = { state: { busy: false, uncertain: false, error: '' }, drafts: {}, controller: {
        pending: () => entry.state.busy || entry.state.uncertain,
        update(next) { if (receipts.get(scope)?.get(id) === entry) { entry.state = { ...entry.state, ...next }; render(); } },
      } };
      entries.set(id, receipt = entry);
    }
    return receipt;
  }
  function render() {
    if (disposed) return;
    const { scope, requests, waiting, files } = snapshot;
    flushSync(() => root.render(<>
      {requests.map(request => <RequestCard key={`${scope}:${request.id}`} request={request} receipt={receiptFor(scope, String(request.id))}
        available={available} paths={files[String(request.id)]} onAnswer={onAnswer} />)}
      {waiting && !requests.length ? <div id="requests-unavailable" className="request"><h2>等待状态已恢复</h2>
        <p>请求内容暂不可用。可返回原客户端处理，或停止当前任务。</p></div> : null}
    </>));
  }
  return {
    update(next: RequestsSnapshot) {
      snapshot = next;
      // An empty loading view is not evidence that a request was resolved.
      // Keep each chat's drafts and pending replies until a synced snapshot removes them.
      if (next.synced) {
        const entries = receipts.get(next.scope), ids = new Set(next.requests.map(request => String(request.id)));
        for (const id of entries?.keys() || []) if (!ids.has(id)) entries?.delete(id);
        if (!entries?.size) receipts.delete(next.scope);
      }
      render();
    },
    setAvailable(value: boolean) { if (available !== value) { available = value; render(); } },
    clear() { snapshot = { scope: '', requests: [], waiting: false, files: {}, synced: false }; render(); },
    dispose() { if (!disposed) { disposed = true; receipts.clear(); flushSync(() => root.unmount()); } },
  };
}
