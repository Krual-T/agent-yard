import { useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';

export interface TranscriptItem {
  id: string;
  element: HTMLElement;
}

export interface ActivityUnit {
  key: string;
  items: TranscriptItem[];
  group?: {
    label: string;
    state: string;
    running: boolean;
    hasFileChanges: boolean;
  };
}

export interface TurnProps {
  users: TranscriptItem[];
  activity: ActivityUnit[];
  answer: TranscriptItem[];
  after: TranscriptItem[];
  plans: TranscriptItem[];
  collapsible: boolean;
  expanded: boolean;
  activityLabel: string;
  hasActivity: boolean;
  history: { earlier: boolean; busy: boolean; error: string; latest: boolean; tailGap: boolean };
  thinking: { visible: boolean; label: string };
  result: { text: string; error: boolean };
  holdViewport: () => void;
  restoreViewport: () => void;
  toggleActivity: (expanded: boolean) => void;
  retryHistory: () => void;
  showLatest: () => void;
}

// Markdown, terminal output and diff viewers keep their existing node identity.
// React owns the slot; those renderers own only its otherwise empty contents.
function Item({ item }: { item: TranscriptItem }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (ref.current && item.element.parentElement !== ref.current) ref.current.append(item.element);
  }, [item.element]);
  return <div className="turn-item" data-item-slot={item.id} ref={ref} />;
}

function Items({ items }: { items: TranscriptItem[] }) {
  return items.map(item => <Item key={item.id} item={item} />);
}

function StatusLabel({ label, className }: { label: string; className: string }) {
  return <span className={`reasoning-label ${className}`}>
    <span>{label}</span>
    <span className="reasoning-shimmer" aria-hidden="true"><span className="reasoning-highlight">{label}</span></span>
  </span>;
}

function ToolGroup({ unit, holdViewport, restoreViewport }: {
  unit: ActivityUnit; holdViewport: () => void; restoreViewport: () => void;
}) {
  const group = unit.group!;
  // Leave `open` to the reader. A stream update must preserve native disclosure state.
  return <details className={`activity-group${group.running ? ' is-running' : ''}${group.hasFileChanges ? ' has-file-changes' : ''}`}
    data-group-key={unit.key} data-state={group.state} onToggle={restoreViewport}>
    <summary title={group.label} aria-label={group.label} onClick={holdViewport}>
      <StatusLabel label={group.label} className="activity-group-label" />
    </summary>
    <div className="activity-group-body"><Items items={unit.items} /></div>
  </details>;
}

export function TurnContent(props: TurnProps) {
  const { history, thinking, result } = props;
  const collapsed = props.collapsible && !props.expanded;
  return <>
    <div className="item-history" hidden={!history.earlier || collapsed}>
      <span className="history-spinner" aria-hidden="true" hidden={!history.busy} />
      <span role="status" className={history.busy ? 'sr-only' : undefined}>{history.busy ? '正在加载更早活动…' : history.error}</span>
      <button type="button" className="text-button" hidden={!history.error} disabled={history.busy} onClick={props.retryHistory}>重试</button>
    </div>
    <button type="button" className="text-button item-history" hidden={!history.latest} onClick={props.showLatest}>
      {history.tailGap ? '查看最新记录 ↓' : '查看本轮最新活动 ↓'}
    </button>
    <Items items={props.users} />
    <section className={`turn-activity${props.collapsible ? ' is-collapsible' : ''}`} hidden={!props.hasActivity}>
      <button type="button" className="turn-activity-toggle" hidden={!props.collapsible} aria-expanded={!collapsed}
        onClick={() => { props.holdViewport(); props.toggleActivity(collapsed); }}>{props.activityLabel}</button>
      <div className="turn-activity-body" hidden={collapsed}>
        {props.activity.map(unit => unit.group
          ? <ToolGroup key={unit.key} unit={unit} holdViewport={props.holdViewport} restoreViewport={props.restoreViewport} />
          : <Items key={unit.key} items={unit.items} />)}
      </div>
    </section>
    <Items items={props.answer} />
    <Items items={props.after} />
    <Items items={props.plans} />
    <div className="reasoning is-running turn-thinking" role="status" title={thinking.label} hidden={!thinking.visible}>
      <StatusLabel label={thinking.label} className="activity-group-label" />
    </div>
    <div className={`turn-result${result.error ? ' error' : ''}`}>{result.text}</div>
  </>;
}

export function createTurnRenderer(container: HTMLElement) {
  const root = createRoot(container);
  return {
    render(props: TurnProps) {
      // The caller immediately measures the committed layout to restore the reading anchor.
      flushSync(() => root.render(<TurnContent {...props} />));
      props.restoreViewport();
    },
    get historyElement() { return container.querySelector<HTMLDivElement>('.item-history'); },
    dispose() { flushSync(() => root.unmount()); },
  };
}
