import { lazy, Suspense, useCallback } from 'react';
import { loadMessageReader } from '../conversation/load-message-reader.ts';
import { MessageMarkdown } from '../markdown/message-markdown.tsx';
import { messageDisplayText, plainResponseQuoteText } from '@agent-yard/agent-core';

type MessageBodyProps = {
  text: string;
  streaming?: boolean;
  user?: boolean;
  normalized?: boolean;
  onFollowup?: (text: string) => void;
  slashCommands?: ReadonlySet<string>;
};

function PlainMessage({ text, user }: MessageBodyProps) {
  return <p className="_Paragraph_1fgd0_2" dir="auto">{user ? plainResponseQuoteText(text) : text}</p>;
}

const Markdown = lazy(async () => {
  try {
    const { lexMessage, lexUserMessage } = await loadMessageReader();
    return {
      default: function LoadedMarkdown({ text, streaming = false, user, onFollowup, slashCommands }: MessageBodyProps) {
        const lex = useCallback((source: string) => (
          user ? lexUserMessage(source, slashCommands?.size ? { slashCommands } : undefined) : lexMessage(source)
        ), [user, slashCommands]);
        return <MessageMarkdown text={text} lex={lex} streaming={streaming} onFollowup={onFollowup} />;
      },
    };
  } catch { return { default: PlainMessage }; }
});
export function MessageBody({ text, streaming = false, user, normalized: alreadyNormalized = false, onFollowup, slashCommands }: MessageBodyProps) {
  // User prompts are displayed verbatim; pre-normalized assistant replies skip a second pass.
  const normalized = alreadyNormalized && !user
    ? { content: text, removed: false, incomplete: false }
    : messageDisplayText(text, { user, streaming });
  const content = normalized.content;
  if (!content && normalized.removed) return null;
  const plain = <PlainMessage text={content} user={user} />;
  return <div className="yard-source-message-markdown _MarkdownRoot_1fgd0_2" data-markdown-text-style={user ? 'user-message' : 'assistant-message'} dir="auto">
    <Suspense fallback={plain}><Markdown text={content} streaming={streaming} user={user} onFollowup={onFollowup} slashCommands={slashCommands} /></Suspense>
  </div>;
}
