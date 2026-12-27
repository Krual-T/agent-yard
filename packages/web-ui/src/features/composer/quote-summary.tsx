import { ArrowUp, MessageSquare, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Node } from 'prosemirror-model';

export function QuoteSummary({ quotes, change }: { quotes: Node[]; change(target?: Node, comment?: string): void }) {
  const popup = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState<Node>();
  const [comment, setComment] = useState('');
  function show() {
    const panel = popup.current, anchor = button.current;
    if (!panel || !anchor) return;
    if (!panel.matches(':popover-open')) panel.showPopover();
    const rect = anchor.getBoundingClientRect();
    panel.style.left = Math.max(8, Math.min(rect.left, innerWidth - panel.offsetWidth - 8)) + 'px';
    const above = rect.top >= innerHeight - rect.bottom;
    panel.style.setProperty('--available-height', (above ? rect.top : innerHeight - rect.bottom) - 16 + 'px');
    panel.style.bottom = above ? innerHeight - rect.top + 'px' : 'auto';
    panel.style.top = above ? 'auto' : rect.bottom + 'px';
  }
  useEffect(() => {
    function reposition() { if (popup.current?.matches(':popover-open')) show(); }
    window.addEventListener('resize', reposition);
    return () => window.removeEventListener('resize', reposition);
  }, []);
  function edit(node: Node) {
    setEditing(node);
    setComment(node.attrs.comment);
    show();
  }
  return <div className="yard-quote-summary" onMouseLeave={() => {
    if (!editing) popup.current?.hidePopover();
  }}>
    <button type="button" ref={button} onMouseEnter={show} onClick={() => quotes.length === 1 ? edit(quotes[0]!) : show()}>
      <MessageSquare size={15} />{quotes.length} 条注释
    </button>
    <button type="button" data-remove-quote="" aria-label="移除注释附件" onClick={() => change()}><X size={12} /></button>
    <div ref={popup} popover="auto" className="yard-quote-popup" onToggle={event => {
      if (event.newState === 'closed') setEditing(undefined);
    }}>
      <div>{quotes.map((node, index) => editing && node !== editing ? null :
        <div key={index} className="yard-quote-row">
          <span>{index + 1}.</span>
          <button type="button" aria-label="编辑引用评论" onClick={() => edit(node)}>
            <small>所选文本：</small>{node.attrs.text}
            {!editing && node.attrs.comment && <><small>用户评论：</small>{node.attrs.comment}</>}
          </button>
          <button type="button" aria-label={editing ? '关闭' : '移除引用'} onClick={() => {
            if (editing) popup.current?.hidePopover();
            else change(node);
          }}><X size={14} /></button>
        </div>)}
        {editing && <div className="yard-quote-edit">
          <textarea autoFocus aria-label="用户评论" placeholder="添加评论…" value={comment} onChange={event => setComment(event.target.value)} />
          <button type="button" aria-label="保存" onClick={() => {
            popup.current?.hidePopover();
            change(editing, comment);
          }}><ArrowUp size={16} /></button>
        </div>}
      </div>
    </div>
  </div>;
}
