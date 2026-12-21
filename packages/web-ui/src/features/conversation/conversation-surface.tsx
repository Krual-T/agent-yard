import type { ReactNode } from 'react';
import type { OutputFile } from '../outputs/output-types.ts';
import { WorkspaceOutputLinks } from '../markdown/message-markdown.tsx';
import type { ActiveChatTarget, HarnessCapabilities } from './chat-engine.ts';
import type { EditableImage } from '../images/image-edit-model.ts';

export interface ConversationSurfaceLinks {
  cwd: string;
  hostId?: string;
  threadId?: string;
  open(file: OutputFile): void;
  openPage?(url: string): void;
  reveal?(file: OutputFile): void;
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
