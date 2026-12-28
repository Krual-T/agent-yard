import {
  record,
  type AppServerItem,
} from '@agent-yard/protocol';
import {
  isDisplayBubble,
  transcriptActivityLabel,
  type DisplayItemEntry,
  type TurnBlock,
  type TurnTranscript,
  type WorkspaceTurn,
  TurnStream,
} from '@agent-yard/agent-core';
import { Fragment, type ReactNode } from 'react';
import { ActivityShimmer } from '../../ui/activity-shimmer.tsx';
import { messageNavigationId } from '../messages/message-navigation-history.ts';
import { TurnActivity } from '../tools/turn-activity.tsx';
import type { OpenSubagent } from '../tools/turn-agents.tsx';
import { PlanCard, TodoListCard } from '../tools/turn-plan.tsx';
import type { Elicitation } from '../tools/turn-elicitation.tsx';

function turnStatusLabel(status: unknown) {
  return transcriptActivityLabel(status) ?? 'Working';
}

export interface TranscriptTurnBlocksProps {
  turn: WorkspaceTurn;
  blocks: readonly TurnBlock[];
  transcript: TurnTranscript;
  stream: TurnStream;
  displayProjection: readonly DisplayItemEntry[];
  active: boolean;
  nowMs?: number;
  renderedAnswerIds: ReadonlySet<string>;
  lastActivity?: TurnBlock;
  sectionExpanded(sectionKey: string | undefined): boolean;
  inlineExpanded: boolean;
  changeWork(sectionKey: string, expanded: boolean): void;
  restorePrompts?(items: AppServerItem[]): void;
  loadActivity?: (threadId: string, turnId: string, hostId: string) => Promise<AppServerItem[]>;
  toolInspected?: boolean;
  pendingRequest?: boolean;
  waitingForInput?: boolean;
  externalInput?: Elicitation;
  subagents?: ReadonlyMap<string, import('@agent-yard/protocol').AppServerThread>;
  openSubagent?: OpenSubagent;
  renderImages?(items: AppServerItem[]): ReactNode;
  renderQuestion?(item: AppServerItem): ReactNode;
  renderAnswer(context: { item: AppServerItem; displayText: string; finalAnswer: boolean }): ReactNode;
  renderPrompt(context: { item: AppServerItem; firstPrompt: boolean }): ReactNode;
}

export function TranscriptTurnBlocks({
  turn,
  blocks,
  transcript,
  stream,
  displayProjection,
  active,
  nowMs,
  renderedAnswerIds,
  lastActivity,
  sectionExpanded,
  inlineExpanded,
  changeWork,
  restorePrompts,
  loadActivity,
  toolInspected = false,
  pendingRequest = false,
  waitingForInput = false,
  externalInput,
  subagents,
  openSubagent,
  renderImages,
  renderQuestion,
  renderAnswer,
  renderPrompt,
}: TranscriptTurnBlocksProps) {
  const firstPrompt = turn.items.find(isDisplayBubble);
  const answers = blocks.filter(block => block.kind === 'answer');
  const lastAnswer = answers.at(-1);
  return <>
    {blocks.map(block => {
      if (block.kind === 'status') {
        const value = record(block.status);
        const text = turnStatusLabel(block.status);
        return <p key={block.key} className="yard-source-thinking" role="status">
          {value.kind === 'thinking' || value.kind === 'starting' || value.kind === 'wait'
            ? <ActivityShimmer text={text} /> : text}
        </p>;
      }
      if (block.kind === 'activity') {
        const section = block.sectionKey ? transcript.sections.get(block.sectionKey) : undefined;
        const sectionDisclosure = section?.kind === 'disclosure';
        const sectionOpen = sectionDisclosure ? sectionExpanded(block.sectionKey) : true;
        const liveHeader = block.live === true;
        const showHeader = liveHeader || (sectionDisclosure
          ? block.sectionHeader === true
          : block.headerKind === 'inline-recap' || block.ownsWorkHeader === true);
        const stateKey = sectionDisclosure ? block.sectionKey! : 'inline';
        return <Fragment key={block.key}>
          <TurnActivity
            stream={stream}
            turn={turn}
            range={block}
            displayProjection={displayProjection}
            nowMs={nowMs}
            headerOnly={block.headerOnly === true}
            headerKind={block.headerKind}
            recapLabel={block.recapLabel}
            recapDescription={block.recapDescription}
            recapHeaderAction={block.recapHeaderAction}
            responseStatus={block.responseStatus}
            renderedAnswerIds={renderedAnswerIds}
            restorePrompts={restorePrompts}
            loadActivity={loadActivity}
            showHeader={showHeader}
            disclosure={{
              expanded: sectionDisclosure ? sectionOpen : inlineExpanded,
              change: next => changeWork(turn.id + ':' + stateKey, next),
            }}
            toolInspected={toolInspected}
            pendingRequest={block === lastActivity && pendingRequest}
            waitingForInput={block === lastActivity && waitingForInput}
            externalInput={block === lastActivity ? externalInput : undefined}
            subagents={subagents}
            openSubagent={openSubagent}
          />
        </Fragment>;
      }
      if (block.kind === 'images') return renderImages ? <Fragment key={block.key}>{renderImages(block.items)}</Fragment> : null;
      if (block.kind === 'plan') {
        return <PlanCard key={block.key} item={block.item} active={active}
          navigationId={messageNavigationId(turn.id, block.item.id)} />;
      }
      if (block.kind === 'todo-list') return <TodoListCard key={block.key} item={block.item} />;
      if (block.kind === 'question') return renderQuestion ? <Fragment key={block.key}>{renderQuestion(block.item)}</Fragment> : null;
      if (block.kind === 'answer') {
        return <Fragment key={block.key}>{renderAnswer({
          item: block.item,
          displayText: block.displayText,
          finalAnswer: block.item === lastAnswer?.item,
        })}</Fragment>;
      }
      const item = block.item;
      return <Fragment key={block.key}>{renderPrompt({
        item,
        firstPrompt: item === firstPrompt,
      })}</Fragment>;
    })}
  </>;
}
