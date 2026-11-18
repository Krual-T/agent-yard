import type { HostMessage, RpcReply } from '../native/protocol.ts';
import type { StartupSidebar } from '../native/startup-sidebar.ts';
import type { SidebarProject } from '../native/backend-sidebar-state.ts';
import type { BrowserSidechatThreads } from '../native/browser-sidechat-threads.ts';
import type { ModelSummary, Page, SessionConfig, ThreadResponse, ThreadSummary, TurnSummary } from '../../lib/codex-protocol.ts';

type Bridge = { sendMessageFromView(message: HostMessage): Promise<void> };
type WorkspaceWindow = Window & {
  electronBridge: Bridge;
  workbenchStartupSidebar: { load(): Promise<StartupSidebar> };
  workbenchProjectlessThreadCwd(): Promise<{ cwd: string }>;
  workbenchSidechatThreads: BrowserSidechatThreads;
};
const host = window as unknown as WorkspaceWindow;

export function sidebar() {
  return host.workbenchStartupSidebar.load();
}

export const sidechats = host.workbenchSidechatThreads;

export function listSidechats(params: Record<string, unknown>) {
  return request<Page<ThreadSummary>>('thread/list', params);
}

export class WorkspaceRequestError extends Error {
  readonly uncertain: boolean;
  constructor(message: string, uncertain: boolean) {
    super(message); this.uncertain = uncertain;
  }
}

function request<T>(method: string, params: Record<string, unknown>, type = 'mcp-request'): Promise<T> {
  const hostId = 'local';
  const id = crypto.randomUUID();
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => fail(new WorkspaceRequestError('The host did not respond.', method === 'turn/start')), 60_000);
    function done() {
      clearTimeout(timer);
      window.removeEventListener('message', receive);
    }
    function fail(error: unknown) {
      done();
      reject(error);
    }
    function receive(event: MessageEvent<HostMessage & { message?: RpcReply }>) {
      if (event.source !== window || event.origin !== location.origin ||
          event.data?.type !== 'mcp-response' || event.data.hostId !== hostId || event.data.message?.id !== id) return;
      done();
      const reply = event.data.message;
      if (reply.error) reject(new WorkspaceRequestError(reply.error.message,
        !!reply.error.data && typeof reply.error.data === 'object' && 'uncertain' in reply.error.data && reply.error.data.uncertain === true));
      else resolve(reply.result as T);
    }
    window.addEventListener('message', receive);
    void host.electronBridge.sendMessageFromView({ type, hostId, request: { id, method, params } }).catch(fail);
  });
}

export async function history(threadId: string, cursor: string | null = null) {
  // Reading history is independent of workspace mutation and runtime resume.
  const [thread, page] = await Promise.all([
    cursor ? null : request<ThreadResponse>('thread/read', { threadId, includeTurns: false }),
    request<Page<TurnSummary>>('thread/turns/list', { threadId, cursor, limit: 2, sortDirection: 'desc', itemsView: 'summary' }),
  ]);
  return { thread: thread?.thread, turns: page.data.slice().reverse(), nextCursor: page.nextCursor };
}

type Model = ModelSummary & { model?: string; displayName?: string };
type Account = { requiresOpenaiAuth?: boolean };

export async function projectRoot(id: string) {
  const { project } = await request<{ project: SidebarProject }>('project/read', { projectId: id });
  const cwd = project.roots[0]?.path;
  if (!cwd) throw new Error('This project has no workspace folder.');
  return cwd;
}

export async function composerSettings(cwd?: string) {
  const [{ config }, models] = await Promise.all([
    request<{ config: SessionConfig }>('config/read', { cwd, includeLayers: false }),
    request<Page<Model>>('model/list', {}),
  ]);
  const model = models.data.find(value => value.model === config.model || value.id === config.model)
    ?? models.data.find(value => value.isDefault);
  return { config, modelLabel: model?.displayName ?? config.model ?? '',
    effort: config.model_reasoning_effort ?? undefined };
}

async function ensureSignedIn() {
  const account = await request<Account>('account/read', { refreshToken: false });
  if (account.requiresOpenaiAuth) throw new Error('Sign in to Codex to send a message.');
}

function startTurn(threadId: string, text: string) {
  return request<{ turn: TurnSummary }>('turn/start', {
    threadId, clientUserMessageId: crypto.randomUUID(),
    input: [{ type: 'text', text, text_elements: [] }],
  });
}

export async function sendExistingThread(threadId: string, text: string, stillSelected: () => boolean) {
  await ensureSignedIn();
  if (!stillSelected()) throw new Error('The conversation changed before the message was sent.');
  const resumed = await resumeThread(threadId);
  if (resumed.thread.id !== threadId || !stillSelected()) throw new Error('The conversation changed before the message was sent.');
  // Send on the resumed native session, leaving its permissions and model
  // configuration in the daemon. Do not retry a turn whose outcome is unknown.
  return startTurn(threadId, text);
}

export function resumeThread(threadId: string) {
  return request<ThreadResponse>('thread/resume', { threadId, excludeTurns: true });
}

export async function forkSidechat(threadId: string, stillSelected: () => boolean) {
  await ensureSignedIn();
  if (!stillSelected()) throw new Error('The conversation changed before the side chat was created.');
  if (!sidechats.supportsHost('local')) throw new Error('Side chats require Codex CLI 0.169.1 or later.');
  const { thread } = await request<ThreadResponse>('thread/fork', {
    threadId, attachToSource: true, ephemeral: false, excludeTurns: true,
  });
  if (thread.attachedToThreadId !== threadId || thread.ephemeral) throw new Error('The host did not save this side chat.');
  return thread;
}

export function interruptTurn(threadId: string, turnId: string) {
  return request('turn/interrupt', { threadId, turnId });
}

export async function sendNewThread(projectId: string | undefined, text: string, stillComposing: () => boolean,
  observe: (id: string) => void) {
  const check = () => {
    if (!stillComposing()) throw new Error('The workspace changed before the message was sent.');
  };
  await ensureSignedIn();
  check();
  const cwd = projectId === undefined ? (await host.workbenchProjectlessThreadCwd()).cwd : await projectRoot(projectId);
  check();
  // Reuse the native hidden-start flow. A change of destination during start
  // leaves the thread private, to be cleaned up by the same host expiry.
  const { thread } = await request<ThreadResponse>('thread/start', { cwd, historyMode: 'paginated',
    ...(projectId ? { projectId } : {}) }, 'thread-prewarm-start');
  check();
  observe(thread.id);
  const { turn } = await startTurn(thread.id, text);
  return { thread, turn };
}

export function onTurnCompleted(threadId: string, refresh: () => void) {
  const receive = (event: MessageEvent<HostMessage & { params?: { threadId?: string } }>) => {
    if (event.source === window && event.origin === location.origin && event.data?.type === 'mcp-notification' &&
        event.data.hostId === 'local' && event.data.method === 'turn/completed' && event.data.params?.threadId === threadId) refresh();
  };
  window.addEventListener('message', receive);
  return () => window.removeEventListener('message', receive);
}

export function browserAtoms(): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem('native-atoms') ?? '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

export function writeAtom(key: string, value: unknown) {
  return host.electronBridge.sendMessageFromView({ type: 'persisted-atom-update', key, value });
}
