import type { AppServerTurn } from '@agent-yard/protocol';
import type { ComposerReference } from '../composer/composer-references.ts';
import type { OutputType, PluginMention } from '../outputs/output-types.ts';
import type { ResponseQuote } from './response-selection.tsx';
import { parseWorkspaceAcpRoute, parseWorkspaceThreadRoute } from '../../app/routing.ts';

export interface ActiveChatTarget {
  id: string;
  hostId: string;
  engine: 'codex' | 'acp';
  harnessId: string;
  harnessLabel: string;
  route: string;
}

export interface HarnessCapabilities {
  fork: boolean;
  forkFromTurn: boolean;
  sidechat: boolean;
  editMessage: boolean;
  plugins: boolean;
  goals: boolean;
  imageEditor: boolean;
  mcpApps: boolean;
  queuedSidechat: boolean;
}

export interface ChatSubagentItem {
  id: string;
  name: string;
  status?: 'running' | 'completed' | 'errored' | 'stopped';
}

export interface ChatSidechatItem {
  id: string;
  title: string;
  running: boolean;
}

export interface ChatComposerHandle {
  focus(): void;
  appendPrompt(text: string, mode?: 'default' | 'followup'): void;
  addQuote(quote: ResponseQuote): void;
  insertReference(reference: ComposerReference): void;
  openAttachmentPicker(): void;
  appendOutput?(type: OutputType): void;
  insertPlugin?(mention: PluginMention): void;
}

export interface ResolveActiveChatTargetOptions {
  harnessId?: string;
  harnessLabel?: string;
}

export interface HarnessCapabilitiesOptions {
  supportsCodexSidechat?: boolean;
}

const DEFAULT_ACP_HARNESS_LABEL = 'ACP';

function harnessLabel(harnessId: string, label?: string) {
  return label?.trim() || (harnessId === 'codex' ? 'Codex' : harnessId === 'antigravity' ? 'Antigravity' : DEFAULT_ACP_HARNESS_LABEL);
}

export function resolveActiveChatTarget(route: string, options: ResolveActiveChatTargetOptions = {}): ActiveChatTarget | undefined {
  const acp = parseWorkspaceAcpRoute(route);
  if (acp) {
    const id = options.harnessId?.trim() || 'antigravity';
    return { id: acp.sessionId, hostId: 'local', engine: 'acp', harnessId: id, harnessLabel: harnessLabel(id, options.harnessLabel), route };
  }
  const codex = parseWorkspaceThreadRoute(route);
  if (codex) {
    return { id: codex.threadId, hostId: codex.hostId, engine: 'codex', harnessId: 'codex', harnessLabel: 'Codex', route };
  }
  return undefined;
}

export function harnessCapabilities(target: ActiveChatTarget, options: HarnessCapabilitiesOptions = {}): HarnessCapabilities {
  if (target.engine === 'acp') {
    return {
      fork: true,
      forkFromTurn: false,
      sidechat: true,
      editMessage: false,
      plugins: false,
      goals: false,
      imageEditor: false,
      mcpApps: true,
      queuedSidechat: true,
    };
  }
  const sidechat = options.supportsCodexSidechat === true;
  return {
    fork: true,
    forkFromTurn: true,
    sidechat,
    editMessage: true,
    plugins: true,
    goals: true,
    imageEditor: true,
    mcpApps: true,
    queuedSidechat: sidechat,
  };
}

export function formatAcpReferenceText(reference: ComposerReference): string {
  if (reference.kind === 'file' || reference.kind === 'directory') {
    const suffix = reference.kind === 'directory' && !reference.path.endsWith('/') ? '/' : '';
    return `@${reference.path}${suffix}`;
  }
  return `${reference.label} (${reference.path})`;
}

export type ChatLatestTurn = AppServerTurn | undefined;
