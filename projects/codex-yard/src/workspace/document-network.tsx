import { ArrowUpRight, BookmarkCheck, ChevronDown, FolderOpen, Network, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { readWorkspaceDirectory } from './host.ts';
import { outputFileUrl, type OutputFile } from './output-types.ts';
import { usePreference, writePreference } from './preferences.ts';
import { networkNeighborhood, networkScopeDirectory, networkScopeKey, scanDocumentNetwork, type DocumentNetworkData, type NetworkDocument } from './document-network-model.ts';
import NetworkGraph from './document-network-graph.tsx';
import NetworkScopePicker from './document-network-scope.tsx';
import './document-network.css';

const drawingLimit = 240;
const preview = (document: NetworkDocument): OutputFile => ({ path: document.path, name: document.path.split('/').at(-1)!, preview: 'text' });

export default function DocumentNetwork({ root, directory, hostId, active, openFile }: {
  root: string; directory: string; hostId: string; active: boolean; openFile(file: OutputFile): void;
}) {
  const preferenceKey = networkScopeKey(hostId, root);
  const saved = networkScopeDirectory(usePreference<unknown>(preferenceKey, null));
  const [chosen, setChosen] = useState<string>();
  const [editing, setEditing] = useState(false);
  const scope = chosen ?? saved;
  const selectedRoot = scope === undefined ? undefined : root.replace(/\/+$/, '') + (scope ? '/' + scope : '') || '/';
  const [loaded, setLoaded] = useState<{ root: string; data: DocumentNetworkData }>();
  const [attempt, setAttempt] = useState(0), [progress, setProgress] = useState(0), [fault, setFault] = useState<string>();
  const data = loaded?.root === selectedRoot ? loaded?.data : undefined;
  const choosing = editing || scope === undefined;
  useEffect(() => {
    if (!active || choosing || data || selectedRoot === undefined) return;
    const controller = new AbortController();
    setFault(undefined); setProgress(0);
    void scanDocumentNetwork(selectedRoot, {
      list: path => readWorkspaceDirectory(selectedRoot, path, hostId),
      read: async path => {
        const response = await fetch(outputFileUrl({ path, name: path.split('/').at(-1)!, preview: 'text' }, 'content', hostId, 256 * 1024),
          { signal: controller.signal });
        if (!response.ok) throw new Error('Read failed: ' + response.status);
        return response.text();
      },
    }, controller.signal, count => { if (!controller.signal.aborted) setProgress(count); }).then(value => {
      if (!controller.signal.aborted) setLoaded({ root: selectedRoot, data: value });
    }, error => { if (!controller.signal.aborted) setFault(error instanceof Error ? error.message : String(error)); });
    return () => controller.abort();
  }, [active, choosing, data, selectedRoot, hostId, attempt]);

  function refresh() { setFault(undefined); setLoaded(undefined); setAttempt(value => value + 1); }
  return <section className="yard-source-document-network" aria-label="文档网络">
    {choosing ? <NetworkScopePicker root={root} hostId={hostId} initialDirectory={scope ?? directory} savedDirectory={saved}
      apply={async (next, remember) => {
        if (remember) await writePreference(preferenceKey, next);
        setChosen(next); setEditing(false); setFault(undefined);
      }} clear={async () => { await writePreference(preferenceKey, null); setChosen(undefined); setEditing(true); }}
      cancel={scope !== undefined ? () => setEditing(false) : undefined} /> :
      data ? <NetworkContents key={selectedRoot} data={data} root={selectedRoot!} scope={scope} remembered={saved === scope}
        changeScope={() => setEditing(true)} refresh={refresh} openFile={openFile} /> :
        <div className="yard-network-loading"><Network size={28} strokeWidth={1.3} aria-hidden="true" />
          {fault ? <><p role="alert">读取失败：{fault}</p><button type="button" onClick={refresh}>重试</button></> :
            <p role="status" aria-live="polite">正在读取文档… 已读取 {progress} 篇</p>}
          <button type="button" onClick={() => setEditing(true)}>更改范围</button></div>}
  </section>;
}

const groupColors = ['#9b87c7', '#6c9e91', '#c39369', '#769dc3', '#bd7e96', '#a5a46c', '#8c8cc5', '#77a9a9'];

function NetworkContents({ data, root, scope, remembered, changeScope, refresh, openFile }: {
  data: DocumentNetworkData; root: string; scope: string; remembered: boolean;
  changeScope(): void; refresh(): void; openFile(file: OutputFile): void;
}) {
  const [query, setQuery] = useState(''), [tag, setTag] = useState(''), [filter, setFilter] = useState('all');
  const [local, setLocal] = useState(false), [selected, setSelected] = useState<string>();
  const [depth, setDepth] = useState(1), [limit, setLimit] = useState(50);
  const [panelOpen, setPanelOpen] = useState(false), [groupBy, setGroupBy] = useState('none');
  const [labels, setLabels] = useState(true), [arrows, setArrows] = useState(false);
  const [nodeSize, setNodeSize] = useState(1), [linkWidth, setLinkWidth] = useState(1), [linkDistance, setLinkDistance] = useState(100);
  const shell = useRef<HTMLDivElement>(null), panelId = useId();
  const deferred = useDeferredValue(query.trim().toLocaleLowerCase()), distance = useDeferredValue(linkDistance);
  useEffect(() => {
    const element = shell.current;
    if (element) setPanelOpen(element.getBoundingClientRect().width >= 620);
  }, []);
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
  const neighborhood = useMemo(() => local && selected ? networkNeighborhood(selected, data.edges, depth) : undefined, [local, selected, data.edges, depth]);
  const visible = useMemo(() => data.documents.filter(document => {
    const links = connections.get(document.path)!;
    if (filter === 'orphans' && (links.incoming.size || links.outgoing.size) || filter === 'unresolved' && !unresolved.has(document.path)) return false;
    if (tag && !document.tags.includes(tag)) return false;
    if (deferred && ![document.title, document.path, ...document.tags, ...document.aliases].some(text => text.toLocaleLowerCase().includes(deferred))) return false;
    return !neighborhood || neighborhood.has(document.path);
  }), [data, connections, filter, unresolved, tag, deferred, neighborhood]);
  const current = selected ? documents.get(selected) : undefined, neighbors = selected ? connections.get(selected) : undefined;
  const shortPath = (path: string) => path.slice(root.replace(/\/+$/, '').length + 1);
  const groups = useMemo(() => {
    const documentGroups = new Map(data.documents.map(document => [document.path, groupBy === 'tag' ? document.tags[0] ?? '无标签' :
      document.path.slice(root.replace(/\/+$/, '').length + 1).split('/').slice(0, -1)[0] ?? '根目录']));
    const names = [...new Set(documentGroups.values())].sort();
    const colors = new Map(names.map((name, index) => [name, groupColors[index % groupColors.length]!]));
    return { names: colors, documents: groupBy === 'none' ? new Map<string, string>() :
      new Map([...documentGroups].map(([path, group]) => [path, colors.get(group)!])) };
  }, [data, groupBy, root]);
  const drawing = useMemo(() => visible.slice(0, drawingLimit), [visible]);
  const visibleEdges = useMemo(() => {
    const paths = new Set(visible.map(document => document.path));
    return data.edges.filter(edge => paths.has(edge.source) && paths.has(edge.target));
  }, [visible, data.edges]);
  const open = (path: string) => { const document = documents.get(path); if (document) openFile(preview(document)); };
  function select(path?: string) { setSelected(path); if (path) setPanelOpen(true); else setLocal(false); }
  const controls = <div className="yard-network-toolbar">
    <button type="button" className="yard-network-scope-button" aria-label="更改文档范围" title={root} onClick={changeScope}>
      <FolderOpen size={15} aria-hidden="true" /><span>{scope ? scope + '/' : '整个项目'}</span><ChevronDown size={12} aria-hidden="true" />
    </button>
    <span className="yard-network-memory" title={remembered ? '已为此主机和项目保存范围' : '仅此次使用，保留原来的默认范围'}>
      {remembered && <BookmarkCheck size={12} aria-hidden="true" />}{remembered ? '已记住' : '仅此次'}</span>
    <button type="button" aria-label="刷新文档网络" title="刷新" onClick={refresh}><RefreshCw size={15} aria-hidden="true" /></button>
    <button type="button" aria-label="图谱设置" title="图谱设置" aria-expanded={panelOpen} aria-controls={panelId} onClick={() => setPanelOpen(value => !value)}>
      <SlidersHorizontal size={16} aria-hidden="true" /></button>
  </div>;
  return <div className="yard-network-shell" ref={shell}>
    {controls}
    {!data.documents.length ? <div className="yard-network-empty"><Network size={34} strokeWidth={1.2} aria-hidden="true" />
      <h2>还没有文档</h2><p>此范围没有可读取的 Markdown 文档。</p><button type="button" onClick={changeScope}>选择其他文件夹</button></div> : <>
      <div className="yard-network-modebar"><div role="group" aria-label="关系图范围">
        <button type="button" aria-pressed={!local} onClick={() => setLocal(false)}>全局</button>
        <button type="button" aria-pressed={local} disabled={!selected} onClick={() => setLocal(true)}>当前页关联</button>
      </div>{local && <label>深度<input aria-label="局部关系深度" type="range" min="1" max="4" value={depth}
        onChange={event => setDepth(Number(event.currentTarget.value))} /><output>{depth}</output></label>}</div>
      <div className="yard-network-stage" data-panel-open={panelOpen}>
        <NetworkGraph documents={drawing} edges={visibleEdges} selected={selected} select={select} open={open} colors={groups.documents}
          labels={labels} arrows={arrows} nodeSize={nodeSize} linkWidth={linkWidth} linkDistance={distance} />
        {!visible.length && <p className="yard-network-no-match" role="status">没有匹配的文档，请调整搜索或筛选。</p>}
        <aside className="yard-network-settings" id={panelId} aria-label="图谱设置" hidden={!panelOpen} inert={!panelOpen}>
          <header><strong>图谱设置</strong><button type="button" aria-label="关闭图谱设置" title="关闭" onClick={() => setPanelOpen(false)}><X size={14} /></button></header>
          {current && <section className="yard-source-network-selection" aria-label="选中文档">
            <header><strong>{current.title}</strong><button type="button" aria-label="打开文档" title="打开文档" onClick={() => open(current.path)}><ArrowUpRight size={15} /></button></header>
            <p title={current.path}>{shortPath(current.path)}</p>
            <div className="yard-source-network-links"><div><h3>入链 {neighbors?.incoming.size ?? 0}</h3>
              {[...neighbors?.incoming ?? []].map(path => <button type="button" key={path} title={shortPath(path)} onClick={() => select(path)}>{documents.get(path)?.title}</button>)}</div>
              <div><h3>出链 {neighbors?.outgoing.size ?? 0}</h3>
                {[...neighbors?.outgoing ?? []].map(path => <button type="button" key={path} title={shortPath(path)} onClick={() => select(path)}>{documents.get(path)?.title}</button>)}</div></div>
            {unresolved.has(current.path) && <details><summary>未解析链接</summary><ul>
              {data.unresolved.filter(link => link.source === selected).map(link => <li key={link.href}>{link.href}</li>)}</ul></details>}
          </section>}
          <details open className="yard-network-settings-section"><summary>筛选</summary><div className="yard-source-network-filters">
            <label className="yard-source-network-search"><Search size={13} aria-hidden="true" /><input type="search" aria-label="搜索文档网络" placeholder="搜索文件…"
              value={query} onChange={event => { setQuery(event.target.value); setLimit(50); }} /></label>
            <label>文档<select aria-label="筛选文档" value={filter} onChange={event => { setFilter(event.target.value); setLimit(50); }}>
              <option value="all">所有文档</option><option value="orphans">孤立文档</option><option value="unresolved">含未解析链接</option></select></label>
            <label>标签<select aria-label="筛选标签" value={tag} onChange={event => { setTag(event.target.value); setLimit(50); }}>
              <option value="">所有标签</option>{tags.map(([tag, count]) => <option key={tag} value={tag}>{tag} ({count})</option>)}</select></label>
          </div></details>
          <details className="yard-network-settings-section"><summary>分组</summary><div className="yard-network-settings-fields">
            <label>分组方式<select aria-label="文档分组方式" value={groupBy} onChange={event => setGroupBy(event.target.value)}>
              <option value="none">不分组</option><option value="tag">按首个标签</option><option value="folder">按文件夹</option></select></label>
            {groupBy !== 'none' && <ul className="yard-network-group-legend">{[...groups.names].slice(0, 12).map(([name, color]) => <li key={name}>
              <i style={{ background: color }} aria-hidden="true" /><span>{groupBy === 'tag' && name !== '无标签' ? '#' : ''}{name}</span></li>)}
              {groups.names.size > 12 && <li>另有 {groups.names.size - 12} 个分组</li>}</ul>}
          </div></details>
          <details className="yard-network-settings-section"><summary>显示</summary><div className="yard-network-settings-fields">
            <label>文档名称<input type="checkbox" aria-label="显示文档名称" checked={labels} onChange={event => setLabels(event.currentTarget.checked)} /></label>
            <label>链接箭头<input type="checkbox" aria-label="显示链接箭头" checked={arrows} onChange={event => setArrows(event.currentTarget.checked)} /></label>
            <label>节点大小<input type="range" aria-label="节点大小" min="0.6" max="2" step="0.1" value={nodeSize} onChange={event => setNodeSize(Number(event.currentTarget.value))} /></label>
            <label>连线粗细<input type="range" aria-label="连线粗细" min="0.5" max="3" step="0.1" value={linkWidth} onChange={event => setLinkWidth(Number(event.currentTarget.value))} /></label>
            <label>链接距离<input type="range" aria-label="链接距离" min="50" max="180" step="10" value={linkDistance} onChange={event => setLinkDistance(Number(event.currentTarget.value))} /></label>
          </div></details>
          <details className="yard-network-settings-section"><summary>统计</summary><dl className="yard-source-network-stats" aria-label="文档统计">
            <div><dt>文档</dt><dd>{data.documents.length}</dd></div><div><dt>文档间链接</dt><dd>{data.edges.length}</dd></div>
            <div><dt>标签</dt><dd>{tags.length}</dd></div><div><dt>孤立文档</dt><dd>{orphans.length}</dd></div>
            <div><dt>未解析链接</dt><dd>{data.unresolved.length}</dd></div>
            <div><dt>正文字符</dt><dd>{data.documents.reduce((sum, document) => sum + document.characters, 0).toLocaleString()}</dd></div>
          </dl></details>
          <details className="yard-network-settings-section yard-source-network-documents"><summary>文档列表 <span>{visible.length}</span></summary>
            <ul>{visible.slice(0, limit).map(document => <li key={document.path}>
              <button type="button" aria-pressed={selected === document.path} onClick={() => select(document.path)} title={shortPath(document.path)}>
                <span>{document.title}</span><small>{shortPath(document.path)}</small></button>
              <button type="button" aria-label={'打开 ' + document.title} onClick={() => open(document.path)}><ArrowUpRight size={13} /></button>
            </li>)}</ul>{visible.length > limit && <button type="button" onClick={() => setLimit(value => value + 50)}>显示更多</button>}
          </details>
        </aside>
      </div>
      <footer className="yard-network-footer"><span>{visible.length} 篇文档<span aria-hidden="true"> · </span>{visibleEdges.length} 条链接</span>
        <span className="yard-network-gesture-hint">滚轮缩放 · 拖动平移</span>
        {visible.length > drawingLimit && <span>图中显示前 {drawingLimit} 篇，可搜索缩小范围</span>}</footer>
    </>}
    {data.notes.length > 0 && <details className="yard-source-network-notes"><summary>扫描未完成：{data.notes.length} 项提示</summary>
      <ul>{data.notes.map(note => <li key={note}>{note}</li>)}</ul><p>关系与统计来自已读取文档。</p></details>}
  </div>;
}
