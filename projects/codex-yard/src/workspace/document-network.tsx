import { Minus, Plus, RefreshCw, Search, Scan, ArrowUpRight } from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { readWorkspaceDirectory } from './host.ts';
import { outputFileUrl, type OutputFile } from './output-types.ts';
import { documentNetworkLayout, scanDocumentNetwork, type DocumentNetworkData, type NetworkDocument } from './document-network-model.ts';
import './document-network.css';

const drawingLimit = 240;
const empty: DocumentNetworkData = { documents: [], edges: [], unresolved: [], notes: [] };
const preview = (document: NetworkDocument): OutputFile => ({ path: document.path, name: document.path.split('/').at(-1)!, preview: 'text' });

export default function DocumentNetwork({ root, directory, hostId, active, openFile }: {
  root: string; directory: string; hostId: string; active: boolean; openFile(file: OutputFile): void;
}) {
  const [scope, setScope] = useState(directory ? 'folder' : 'project');
  const selectedRoot = scope === 'folder' && directory ? root.replace(/\/+$/, '') + '/' + directory : root;
  const [loaded, setLoaded] = useState<{ root: string; data: DocumentNetworkData }>();
  const [attempt, setAttempt] = useState(0), [progress, setProgress] = useState(0), [fault, setFault] = useState<string>();
  const [loading, setLoading] = useState(false);
  const data = loaded?.root === selectedRoot ? loaded.data : undefined;
  useEffect(() => {
    if (!active || data) return;
    const controller = new AbortController();
    setFault(undefined); setLoading(true); setProgress(0);
    void scanDocumentNetwork(selectedRoot, {
      list: path => readWorkspaceDirectory(selectedRoot, path, hostId),
      read: async path => {
        const response = await fetch(outputFileUrl({ path, name: path.split('/').at(-1)!, preview: 'text' }, 'content', hostId, 256 * 1024),
          { signal: controller.signal });
        if (!response.ok) throw new Error('Read failed: ' + response.status);
        return response.text();
      },
    }, controller.signal, count => { if (!controller.signal.aborted) setProgress(count); }).then(value => {
      if (!controller.signal.aborted) { setLoaded({ root: selectedRoot, data: value }); setLoading(false); }
    }, error => {
      if (!controller.signal.aborted) { setFault(error instanceof Error ? error.message : String(error)); setLoading(false); }
    });
    return () => controller.abort();
  }, [active, data, selectedRoot, hostId, attempt]);

  return <section className="yard-source-document-network" aria-label="文档网络">
    <header>
      <label>范围<select aria-label="文档网络范围" value={scope} onChange={event => setScope(event.target.value)}>
        {directory && <option value="folder">当前文件夹</option>}<option value="project">整个项目</option>
      </select></label>
      <button type="button" aria-label="刷新文档网络" disabled={loading} onClick={() => { setLoaded(undefined); setAttempt(value => value + 1); }}>
        <RefreshCw size={14} aria-hidden="true" />刷新
      </button>
    </header>
    <p className="yard-source-network-root" title={selectedRoot}>{selectedRoot}</p>
    <p className="yard-source-network-caption">从原文件读取 Markdown 链接、双链和标签。索引只保留在当前页面，点击刷新重新扫描。</p>
    {fault ? <p role="alert">读取失败：{fault}<button type="button" onClick={() => setAttempt(value => value + 1)}>重试</button></p> :
      !data ? <p role="status" aria-live="polite">正在读取文档… 已读取 {progress} 篇</p> :
        <NetworkContents key={selectedRoot} data={data} root={selectedRoot} openFile={openFile} />}
  </section>;
}

function NetworkContents({ data = empty, root, openFile }: { data: DocumentNetworkData; root: string; openFile(file: OutputFile): void }) {
  const [query, setQuery] = useState(''), [tag, setTag] = useState(''), [filter, setFilter] = useState('all');
  const [local, setLocal] = useState(false), [selected, setSelected] = useState(data.documents[0]?.path);
  const [limit, setLimit] = useState(50);
  const deferred = useDeferredValue(query.trim().toLocaleLowerCase());
  const documents = useMemo(() => new Map(data.documents.map(document => [document.path, document])), [data]);
  const connections = useMemo(() => {
    const values = new Map<string, { incoming: Set<string>; outgoing: Set<string> }>(data.documents.map(document => [document.path, { incoming: new Set(), outgoing: new Set() }]));
    for (const edge of data.edges) { values.get(edge.source)?.outgoing.add(edge.target); values.get(edge.target)?.incoming.add(edge.source); }
    return values;
  }, [data]);
  const unresolved = useMemo(() => new Set(data.unresolved.map(link => link.source)), [data]);
  const orphans = data.documents.filter(document => !connections.get(document.path)?.incoming.size && !connections.get(document.path)?.outgoing.size);
  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const document of data.documents) for (const tag of document.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [data]);
  const visible = useMemo(() => data.documents.filter(document => {
    const links = connections.get(document.path)!;
    if (filter === 'orphans' && (links.incoming.size || links.outgoing.size) || filter === 'unresolved' && !unresolved.has(document.path)) return false;
    if (tag && !document.tags.includes(tag)) return false;
    if (deferred && ![document.title, document.path, ...document.tags, ...document.aliases].some(text => text.toLocaleLowerCase().includes(deferred))) return false;
    const center = selected && connections.get(selected);
    return !local || document.path === selected || !!center && (center.incoming.has(document.path) || center.outgoing.has(document.path));
  }), [data, connections, filter, unresolved, tag, deferred, selected, local]);
  const drawing = useMemo(() => visible.slice(0, drawingLimit), [visible]);
  const positions = useMemo(() => documentNetworkLayout(drawing.map(document => document.path), data.edges), [drawing, data.edges]);
  const byPosition = useMemo(() => new Map(positions.map(node => [node.path, node])), [positions]);
  const current = selected ? documents.get(selected) : undefined, neighbors = selected ? connections.get(selected) : undefined;
  const [transform, setTransform] = useState({ x: 0, y: 0, zoom: 1 });
  const drag = useRef<{ x: number; y: number; originX: number; originY: number } | undefined>(undefined);
  function zoom(amount: number) { setTransform(value => ({ ...value, zoom: Math.max(0.5, Math.min(4, value.zoom * amount)) })); }
  const open = (path: string) => { const document = documents.get(path); if (document) openFile(preview(document)); };
  const shortPath = (path: string) => path.slice(root.replace(/\/+$/, '').length + 1);
  return <>
    {data.notes.length > 0 && <details className="yard-source-network-notes"><summary>扫描未完成：{data.notes.length} 项提示</summary>
      <ul>{data.notes.map(note => <li key={note}>{note}</li>)}</ul><p>关系与统计来自已读取文档，未解析链接需要结合扫描提示核对。</p>
    </details>}
    <dl className="yard-source-network-stats" aria-label="文档统计">
      <div><dt>文档</dt><dd>{data.documents.length}</dd></div><div><dt>文档间链接</dt><dd>{data.edges.length}</dd></div>
      <div><dt>标签</dt><dd>{tags.length}</dd></div><div><dt>孤立文档</dt><dd>{orphans.length}</dd></div>
      <div><dt>未解析链接</dt><dd>{data.unresolved.length}</dd></div>
      <div><dt>正文字符</dt><dd>{data.documents.reduce((sum, document) => sum + document.characters, 0).toLocaleString()}</dd></div>
    </dl>
    {!data.documents.length ? <p role="status">此范围没有可读取的 Markdown 文档。可返回 Files 选择其他文件夹。</p> : <>
      <div className="yard-source-network-filters">
        <label className="yard-source-network-search"><Search size={14} aria-hidden="true" /><input type="search" aria-label="搜索文档网络" placeholder="搜索标题、路径或标签"
          value={query} onChange={event => { setQuery(event.target.value); setLimit(50); }} /></label>
        <select aria-label="筛选文档" value={filter} onChange={event => { setFilter(event.target.value); setLimit(50); }}>
          <option value="all">所有文档</option><option value="orphans">孤立文档</option><option value="unresolved">含未解析链接</option>
        </select>
        <select aria-label="筛选标签" value={tag} onChange={event => { setTag(event.target.value); setLimit(50); }}>
          <option value="">所有标签</option>{tags.map(([tag, count]) => <option key={tag} value={tag}>{tag} ({count})</option>)}
        </select>
      </div>
      <div className="yard-source-network-graph-controls">
        <div role="group" aria-label="关系图范围"><button type="button" aria-pressed={!local} onClick={() => setLocal(false)}>全局</button>
          <button type="button" aria-pressed={local} disabled={!selected} onClick={() => setLocal(true)}>当前页关联</button></div>
        <span>{visible.length} 篇</span>
        <button type="button" aria-label="缩小关系图" onClick={() => zoom(0.8)}><Minus size={14} /></button>
        <button type="button" aria-label="放大关系图" onClick={() => zoom(1.25)}><Plus size={14} /></button>
        <button type="button" aria-label="重置关系图" onClick={() => setTransform({ x: 0, y: 0, zoom: 1 })}><Scan size={14} /></button>
      </div>
      <svg className="yard-source-network-graph" viewBox="0 0 680 420" aria-label="文档关系图" role="group" tabIndex={0} data-dense={positions.length > 40}
        onPointerDown={event => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const scale = 680 / event.currentTarget.getBoundingClientRect().width;
          drag.current = { x: event.clientX * scale, y: event.clientY * scale, originX: transform.x, originY: transform.y };
        }} onPointerMove={event => {
          if (!drag.current) return;
          const scale = 680 / event.currentTarget.getBoundingClientRect().width;
          setTransform(value => ({ ...value, x: drag.current!.originX + event.clientX * scale - drag.current!.x,
            y: drag.current!.originY + event.clientY * scale - drag.current!.y }));
        }} onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          const directions: Record<string, [number, number]> = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] };
          const direction = directions[event.key];
          if (direction) { event.preventDefault(); setTransform(value => ({ ...value, x: value.x + direction[0], y: value.y + direction[1] })); }
          if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1.25); }
          if (event.key === '-') { event.preventDefault(); zoom(0.8); }
        }}>
        <g transform={`translate(${340 + transform.x} ${210 + transform.y}) scale(${transform.zoom}) translate(-340 -210)`}>
          {data.edges.map(edge => {
            const source = byPosition.get(edge.source), target = byPosition.get(edge.target);
            return source && target && <line key={edge.source + '\n' + edge.target} x1={source.x} y1={source.y} x2={target.x} y2={target.y}
              data-highlight={edge.source === selected || edge.target === selected} />;
          })}
          {positions.map(node => {
            const document = documents.get(node.path)!, links = connections.get(node.path)!;
            return <g key={node.path} role="button" tabIndex={0} aria-label={'选择文档 ' + document.title} aria-pressed={selected === node.path}
              transform={`translate(${node.x} ${node.y})`} data-selected={node.path === selected}
              onPointerDown={event => event.stopPropagation()} onClick={() => setSelected(node.path)} onDoubleClick={() => open(node.path)}
              onKeyDown={event => {
                if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); open(node.path); }
                if (event.key === ' ') { event.preventDefault(); event.stopPropagation(); setSelected(node.path); }
              }}>
              <title>{document.title + '\n' + shortPath(document.path) + '\n入链 ' + links.incoming.size + ' · 出链 ' + links.outgoing.size}</title>
              <rect x={-12} y={-14} width={positions.length > 40 ? 28 : Math.min(18, document.title.length) * 12 + 28} height={28} fill="transparent" />
              <circle r={Math.min(10, 4 + Math.sqrt(links.incoming.size + links.outgoing.size) * 1.2)} />
              <text x={12} y={4}>{document.title.length > 18 ? document.title.slice(0, 17) + '…' : document.title}</text>
            </g>;
          })}
        </g>
      </svg>
      <p className="yard-source-network-caption">点击选择，双击或 Enter 打开文档。拖动空白处平移，使用按钮或 + / − 缩放。
        {visible.length > drawingLimit && `图中显示前 ${drawingLimit} 篇；可搜索、筛选或查看当前页关联。`}</p>
      {current && <section className="yard-source-network-selection" aria-label="选中文档">
        <header><strong>{current.title}</strong><button type="button" onClick={() => open(current.path)}>打开文档<ArrowUpRight size={13} /></button></header>
        <p title={current.path}>{shortPath(current.path)}</p>
        <div className="yard-source-network-links"><div><h3>入链 {neighbors?.incoming.size ?? 0}</h3>
          {[...neighbors?.incoming ?? []].map(path => <button type="button" key={path} title={shortPath(path)} onClick={() => setSelected(path)}>{documents.get(path)?.title}</button>)}</div>
        <div><h3>出链 {neighbors?.outgoing.size ?? 0}</h3>
          {[...neighbors?.outgoing ?? []].map(path => <button type="button" key={path} title={shortPath(path)} onClick={() => setSelected(path)}>{documents.get(path)?.title}</button>)}</div></div>
        {data.unresolved.some(link => link.source === selected) && <div><h3>未解析链接</h3><ul>
          {data.unresolved.filter(link => link.source === selected).map(link => <li key={link.href}>{link.href}</li>)}
        </ul></div>}
      </section>}
      <section className="yard-source-network-documents" aria-label="网络中的文档">
        <h3>文档列表 {visible.length}</h3>
        {!visible.length ? <p role="status">没有匹配的文档，请调整搜索或筛选。</p> : <ul>{visible.slice(0, limit).map(document => <li key={document.path}>
          <button type="button" aria-pressed={selected === document.path} onClick={() => setSelected(document.path)}>
            <span>{document.title}</span><small>{shortPath(document.path)}</small>
          </button><button type="button" aria-label={'打开 ' + document.title} onClick={() => openFile(preview(document))}><ArrowUpRight size={14} /></button>
        </li>)}</ul>}
        {visible.length > limit && <button type="button" onClick={() => setLimit(value => value + 50)}>显示更多</button>}
      </section>
    </>}
  </>;
}
