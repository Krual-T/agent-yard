import type { ReactNode } from 'react';
import type { OutputFile } from '../outputs/output-types.ts';
import { WorkspaceOutputLinks } from '../markdown/message-markdown.tsx';
import type { ActiveChatTarget, HarnessCapabilities } from './chat-engine.ts';
import type { EditableImage } from '../images/image-edit-model.ts';
import type { SessionLinkTarget } from '../messages/session-links.ts';

export type { SessionLinkTarget } from '../messages/session-links.ts';

export interface OpenFileRequestOptions {
  mode?: 'preview' | 'pinned';
  revealTree?: boolean;
}

export interface OpenSessionRequestOptions {
  openInSidePanel?: boolean;
}

export interface ConversationSurfaceLinks {
  cwd: string;
  hostId?: string;
  threadId?: string;
  engine?: 'codex' | 'acp';
  harnessId?: string;
  open(file: OutputFile, options?: OpenFileRequestOptions): void;
  openPage?(url: string): void;
  reveal?(file: OutputFile): void;
  openSession?(target: SessionLinkTarget, options?: OpenSessionRequestOptions): void;
  appendPrompt?(text: string): void;
  openImages?(images: readonly EditableImage[], selectedId: string): void;
}

export function ConversationSurface({ target, capabilities, links, children }: {
  target: ActiveChatTarget;
  capabilities: HarnessCapabilities;
  links: ConversationSurfaceLinks;
  children: ReactNode;
}) {
  return <WorkspaceOutputLinks value={links}>{children}</WorkspaceOutputLinks>;
}
