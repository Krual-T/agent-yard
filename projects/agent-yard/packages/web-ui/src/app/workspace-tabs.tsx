import { FileCode, Pin, X } from 'lucide-react';
import { Fragment, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { OutputFile } from '../features/outputs/output-types.ts';
import type { StartupThread } from '@agent-yard/protocol';
import { parseWorkspaceThreadRoute } from './routing.ts';

const Files = lazy(() => import('../features/files/workspace-files.tsx').then(module => ({ default: module.WorkspaceFiles })));
type DocumentTab = { key: string; owner: string; hostId: string; root: string; file: OutputFile; kept: boolean };
type Guard = () => boolean | Promise<boolean>;

export function useWorkspaceTabs(route: string | undefined, title: string | undefined) {
  const [chats, setChats] = useState<string[]>([]);
  const [documents, setDocuments] = useState<DocumentTab[]>([]);
  const [selected, select] = useState<string>();
  const guards = useRef(new Map<string, Guard>());
  const recent = useRef<string[]>([]);
  const labels = useRef(new Map<string, string>());
  const active = documents.find(doc => doc.key === selected && doc.owner === route);
  useLayoutEffect(() => {
    if (!route) return;
    if (title) labels.current.set(route, title);
    setChats(rows => rows.includes(route) ? rows : [...rows, route]);
    recent.current = [route, ...recent.current.filter(row => row !== route)];
  }, [route, title]);
  useLayoutEffect(() => {
    document.querySelector('.yard-tabs [data-current="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [route, selected, chats, title]);
  useEffect(() => {
    if (!active) return;
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || document.querySelector('dialog:modal, :popover-open')) return;
      select(undefined);
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [active]);

  function keep(key: string) {
    setDocuments(rows => rows.map(doc => doc.key === key ? { ...doc, kept: true } : doc));
  }
  function open(owner: string, hostId: string, cwd: string | undefined, file: OutputFile) {
    const key = JSON.stringify([owner, file.path]);
    const root = cwd && file.path.startsWith(cwd.replace(/\/$/, '') + '/') ? cwd : file.path.slice(0, file.path.lastIndexOf('/')) || '/';
    setDocuments(rows => {
      if (rows.some(doc => doc.key === key)) return rows.map(doc => doc.key === key ? { ...doc, file } : doc);
      return [...rows.filter(doc => doc.kept), { key, owner, hostId, root, file, kept: false }];
    });
    select(key);
  }
  async function closeFile(key: string) {
    const guard = guards.current.get(key);
    if (guard && !await guard()) return;
    setDocuments(rows => rows.filter(doc => doc.key !== key));
    select(current => current === key ? undefined : current);
  }
  function forget(routes: string[]) {
    setChats(rows => rows.filter(row => !routes.includes(row)));
    recent.current = recent.current.filter(row => !routes.includes(row));
    routes.forEach(row => labels.current.delete(row));
  }
  function bar(currentTitle: ReactNode, lookup: (host: string, id: string) => StartupThread | undefined,
    navigate: (to: string) => void, names: Map<string, string>) {
    async function closeChat(owner: string) {
      for (const doc of documents.filter(doc => doc.owner === owner)) {
        const guard = guards.current.get(doc.key);
        if (guard && !await guard()) return;
      }
      setDocuments(rows => rows.filter(doc => doc.owner !== owner));
      forget([owner]);
      if (owner === route) navigate(recent.current[0] ?? '/');
    }
    return chats.length > 0 && <nav className="yard-tabs" aria-label="Open tabs"
      onWheel={event => { if (!event.ctrlKey && !event.deltaX) event.currentTarget.scrollLeft += event.deltaY; }}>
      {chats.map(owner => {
        const target = parseWorkspaceThreadRoute(owner)!;
        const row = lookup(target.hostId, target.threadId);
        const label = names.get(owner) ?? row?.title ?? labels.current.get(owner) ?? target.threadId;
        const current = owner === route && !active;
        const status = row?.attention ? 'Needs attention' : row?.active ? 'Running' : row?.unread ? 'Unread' : undefined;
        return <Fragment key={owner}>
          <div className="yard-tab" data-current={current} onAuxClick={e => { if (e.button === 1) void closeChat(owner); }}>
            {current && currentTitle ? currentTitle : <button type="button" className="yard-tab-label" title={label}
              onClick={() => { select(undefined); if (owner !== route) navigate(owner); }}>{label}</button>}
            <button className="yard-tab-close" type="button" aria-label={'Close ' + label} onClick={() => void closeChat(owner)}>
              {status && <i title={status} aria-label={status} data-status={status} />}<X size={14} />
            </button>
          </div>
          {documents.filter(doc => doc.owner === owner).map(doc =>
            <div key={doc.key} className="yard-tab" data-current={active === doc} data-preview={!doc.kept}
              onAuxClick={e => { if (e.button === 1) void closeFile(doc.key); }}>
              <FileCode size={14} />
              <button className="yard-tab-label" type="button" title={doc.file.path} onDoubleClick={() => keep(doc.key)}
                onClick={() => { if (owner !== route) navigate(owner); select(doc.key); }}>{doc.file.name}</button>
              {!doc.kept && <button type="button" title="Keep open" aria-label="Keep open" onClick={() => keep(doc.key)}><Pin size={13} /></button>}
              <button type="button" className="yard-tab-close" aria-label={'Close ' + doc.file.name} onClick={() => void closeFile(doc.key)}><X size={14} /></button>
            </div>)}
        </Fragment>;
      })}
    </nav>;
  }
  function panes(openPage: (url: string) => void, append: (text: string) => void) {
    return documents.map(doc => <div key={doc.key} className="yard-document" hidden={doc !== active}>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <Files previewOnly root={doc.root} hostId={doc.hostId} file={doc.file}
          onDirty={() => keep(doc.key)}
          registerLeave={guard => { guards.current.set(doc.key, guard); return () => { guards.current.delete(doc.key); }; }}
          onSelectFile={file => open(doc.owner, doc.hostId, doc.root, file)}
          openLinkedFile={file => open(doc.owner, doc.hostId, doc.root, file)} openPage={openPage} appendPrompt={append} />
      </Suspense>
    </div>);
  }
  return { active, select, forget, open, bar, panes };
}
