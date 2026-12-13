import { createReferenceCodec } from '@agent-yard/agent-core';

export type { ComposerReference, ReferenceTextElement, MessageLinkTarget, MessageResource } from '@agent-yard/agent-core';
export const { externalMessageUrl, messageLinkTarget, referenceFromPath, referenceMarkup, referenceSegments, composerReferences, referenceTextElements } =
  createReferenceCodec({ URL, URLSearchParams, TextEncoder });
