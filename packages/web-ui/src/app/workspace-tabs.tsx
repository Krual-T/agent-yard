import { ArrowLeft, FileCode, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import type { OutputFile } from '../features/outputs/output-types.ts';
import type { StartupThread } from '@agent-yard/protocol';

const Files = lazy(() => import('../features/files/workspace-files.tsx').then(module => ({ default: module.WorkspaceFiles })));
type DocumentTab = { key: string; owner: string; hostId: string; root: string; file: OutputFile; kept: boolean };
type Guard = () => boolean | Promise<boolean>;

export function useWorkspaceTabs(route: string | undefined, _title: string | undefined) {
  const [documents, setDocuments] = useState<DocumentTab[]>([]);
  const [selected, select] = useState<string>();
  const guards = useRef(new Map<string, Guard>());
  const active = documents.find(doc => doc.key === selected && doc.owner === route);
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
    setDocuments(rows => rows.filter(doc => !routes.includes(doc.owner)));
  }
  function bar(currentTitle: ReactNode, _lookup: (host: string, id: string) => StartupThread | undefined,
    _navigate: (to: string) => void, _names: Map<string, string>) {
    if (active) {
      return <div className="yard-document-bar" style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
        <button type="button" className="yard-tab-label" onClick={() => select(undefined)} title="Back to chat"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <ArrowLeft size={14} /><span>Chat</span>
        </button>
        <span style={{ opacity: 0.4 }}>/</span>
        <FileCode size={14} />
        <span className="yard-tab-label" title={active.file.path} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{active.file.name}</span>
        <button type="button" className="yard-tab-close" aria-label={'Close ' + active.file.name} onClick={() => void closeFile(active.key)}>
          <X size={14} />
        </button>
      </div>;
    }
    return currentTitle || null;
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
