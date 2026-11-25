import { ChevronLeft, Files, FolderTree, Network, Search, X } from 'lucide-react';
import { lazy, Suspense, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { browserAtoms, writeAtom, type WorkspaceEntry } from './host.ts';
import { OutputPreview } from './output-preview.tsx';
import { outputPreview, type OutputFile } from './output-types.ts';
import { WorkspaceFileTree, workspaceRelativePath } from './workspace-file-tree.tsx';
import './document-network.css';
import './workspace-files.css';

const DocumentNetwork = lazy(() => import('./document-network.tsx'));
const widthAtom = 'workspace-file-tree-width';

function FileTreeSplitter({ width, maximum, resize }: { width: number; maximum: number; resize(width: number, commit: boolean): void }) {
  const drag = useRef<{ pointer: number; origin: number; width: number } | null>(null);
  return <div className="yard-file-tree-splitter" role="separator" tabIndex={0} aria-label="Resize file tree" aria-orientation="vertical"
    aria-valuemin={200} aria-valuemax={maximum} aria-valuenow={width} onKeyDown={event => {
      const next = event.key === 'ArrowLeft' ? width + 10 : event.key === 'ArrowRight' ? width - 10
        : event.key === 'Home' ? 200 : event.key === 'End' ? maximum : undefined;
      if (next === undefined || drag.current) return;
      event.preventDefault(); event.stopPropagation(); resize(next, true);
    }} onPointerDown={event => {
      if (event.button !== 0 || drag.current) return;
      event.preventDefault(); event.currentTarget.focus({ preventScroll: true }); event.currentTarget.setPointerCapture(event.pointerId);
      drag.current = { pointer: event.pointerId, origin: event.clientX, width };
    }} onPointerMove={event => {
      const active = drag.current;
      if (active?.pointer === event.pointerId) resize(active.width + active.origin - event.clientX, false);
    }} onPointerUp={event => {
      const active = drag.current;
      if (active?.pointer !== event.pointerId) return;
      drag.current = null; resize(active.width + active.origin - event.clientX, true);
    }} onLostPointerCapture={event => {
      const active = drag.current;
      if (active?.pointer !== event.pointerId) return;
      drag.current = null; resize(active.width, false);
    }} />;
}

export function WorkspaceFiles({ root, initialQuery = '', hostId, file: controlledFile, onSelectFile, openLinkedFile, openPage, appendPrompt }: {
  root: string; initialQuery?: string; hostId: string; file?: OutputFile; onSelectFile?(file: OutputFile): void;
  openLinkedFile?(file: OutputFile): void; openPage?(url: string): void; appendPrompt?(text: string): void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [selectedFile, setSelectedFile] = useState<OutputFile>();
  const file = controlledFile ?? selectedFile;
  const [input, setInput] = useState(initialQuery), [query, setQuery] = useState(initialQuery);
  const [network, setNetwork] = useState(false), [networkDirectory, setNetworkDirectory] = useState<string>();
  const [directory, setDirectory] = useState('');
  const [available, setAvailable] = useState(0), [treeVisibility, setTreeVisibility] = useState<boolean>();
  const [treeWidth, setTreeWidth] = useState(() => {
    const saved = browserAtoms()[widthAtom];
    return typeof saved === 'number' && Number.isFinite(saved) ? Math.max(200, saved) : 240;
  });
  const narrow = available > 0 && available < 520;
  const treeVisible = treeVisibility ?? (!narrow || !file);
  const maximum = Math.max(200, available * .6), width = Math.min(treeWidth, maximum);
  useLayoutEffect(() => {
    const element = container.current!;
    const observer = new ResizeObserver(([entry]) => { if (entry) setAvailable(entry.contentRect.width); });
    setAvailable(element.clientWidth); observer.observe(element);
    return () => observer.disconnect();
  }, []);
  function openFile(value: OutputFile) {
    if (onSelectFile) onSelectFile(value); else setSelectedFile(value);
    setNetwork(false);
    if (narrow) setTreeVisibility(false);
  }
  function activate(entry: WorkspaceEntry) {
    openFile({ path: root.replace(/\/+$/, '') + '/' + entry.path, name: entry.name, preview: outputPreview(entry.name) });
  }
  function openNetwork() {
    setNetworkDirectory(directory); setNetwork(true);
  }
  const toggleTree = <button type="button" aria-label="Toggle file tree" title="Toggle file tree" aria-pressed={treeVisible}
    onClick={() => setTreeVisibility(!treeVisible)}><FolderTree size={16} aria-hidden="true" /></button>;
  return <div ref={container} className="yard-file-browser" data-narrow={narrow} data-open-file={!!file}
    style={{ '--yard-file-tree-width': width + 'px' } as CSSProperties}>
    <div className="yard-file-browser-panes" hidden={network} inert={network}>
      <div className="yard-file-browser-document">
        {file ? <OutputPreview file={file} hostId={hostId} openFile={openLinkedFile ?? openFile} openPage={openPage} appendPrompt={appendPrompt} actions={toggleTree} /> :
          <><header className="yard-file-toolbar"><span>Files</span>{toggleTree}</header>
            <div className="yard-file-empty"><Files size={24} aria-hidden="true" /><p>Select a file to open it</p></div></>}
      </div>
      {narrow && file && treeVisible && <button type="button" className="yard-file-tree-backdrop" aria-label="Close file tree" onClick={() => setTreeVisibility(false)} />}
      <aside className="yard-file-tree-pane" aria-label="Workspace files" hidden={!treeVisible} inert={!treeVisible}>
        {!narrow && <FileTreeSplitter width={width} maximum={maximum} resize={(value, commit) => {
          const next = Math.min(maximum, Math.max(200, value)); setTreeWidth(next);
          if (commit) void writeAtom(widthAtom, next).catch(console.error);
        }} />}
        <header className="yard-file-toolbar"><span title={root}>{root.split('/').filter(Boolean).at(-1) || '/'}</span>
          <button type="button" aria-label="文档网络" title="文档网络" onClick={openNetwork}><Network size={16} aria-hidden="true" /></button>
          {narrow && file && <button type="button" aria-label="Hide file tree" title="Hide file tree" onClick={() => setTreeVisibility(false)}><X size={16} aria-hidden="true" /></button>}
        </header>
        <form role="search" onSubmit={event => { event.preventDefault(); setQuery(input.trim()); }}>
          <Search size={14} aria-hidden="true" />
          <input type="search" aria-label="Search files" placeholder="Search files" value={input} autoComplete="off" spellCheck={false}
            onChange={event => { setInput(event.target.value); if (!event.target.value) setQuery(''); }} />
          {query && <button type="button" aria-label="Clear file search" title="Clear file search" onClick={() => { setInput(''); setQuery(''); }}><X size={14} aria-hidden="true" /></button>}
        </form>
        <WorkspaceFileTree key={hostId + ':' + root} root={root} hostId={hostId} query={query} activePath={file?.path}
          openFile={activate} selectDirectory={path => { const relative = workspaceRelativePath(root, path); if (relative) setDirectory(relative); }} />
      </aside>
    </div>
    <div className="yard-file-network" hidden={!network} inert={!network}>
      <header className="yard-file-toolbar"><button type="button" onClick={() => setNetwork(false)} aria-label="Files" title="Files"><ChevronLeft size={16} aria-hidden="true" /></button><span>文档网络</span></header>
      {networkDirectory !== undefined && <Suspense fallback={<p role="status">Loading…</p>}><DocumentNetwork key={hostId + ':' + root}
        root={root} directory={networkDirectory} hostId={hostId} active={network} openFile={openFile} /></Suspense>}
    </div>
  </div>;
}
