import { Minus, Plus, Scan } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { documentNetworkLayout, type DocumentNetworkData, type NetworkDocument } from './document-network-model.ts';

type Point = { x: number; y: number };
type Drag = Point & { origin: Point; path?: string; moved: boolean };
const clampZoom = (zoom: number) => Math.max(0.25, Math.min(5, zoom));

export default function NetworkGraph({ documents, edges, selected, select, open, colors, labels, arrows, nodeSize, linkWidth, linkDistance }: {
  documents: NetworkDocument[]; edges: DocumentNetworkData['edges']; selected?: string;
  select(path?: string): void; open(path: string): void; colors: Map<string, string>;
  labels: boolean; arrows: boolean; nodeSize: number; linkWidth: number; linkDistance: number;
}) {
  const frame = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null);
  const marker = useId().replace(/:/g, '');
  const [size, setSize] = useState({ width: 680, height: 420 });
  const [transform, setTransform] = useState({ x: 0, y: 0, zoom: 1 });
  const [overrides, setOverrides] = useState<Map<string, Point>>(() => new Map());
  const [hovered, setHovered] = useState<string>();
  const drag = useRef<Drag | undefined>(undefined), suppressClick = useRef(false);
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width && entry.contentRect.height) {
        setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = element.getBoundingClientRect();
      const x = event.clientX - bounds.left - bounds.width / 2, y = event.clientY - bounds.top - bounds.height / 2;
      setTransform(value => {
        const zoom = clampZoom(value.zoom * Math.exp(-event.deltaY * (event.deltaMode === 1 ? 0.035 : 0.002)));
        const ratio = zoom / value.zoom;
        return { zoom, x: x - (x - value.x) * ratio, y: y - (y - value.y) * ratio };
      });
    };
    element.addEventListener('wheel', wheel, { passive: false });
    return () => element.removeEventListener('wheel', wheel);
  }, []);
  const layout = useMemo(() => documentNetworkLayout(documents.map(document => document.path), edges, { ...size, linkDistance }), [documents, edges, size, linkDistance]);
  const positions = useMemo(() => new Map(layout.map(node => {
    const override = overrides.get(node.path);
    return [node.path, override ? { x: override.x * size.width, y: override.y * size.height } : node];
  })), [layout, overrides, size]);
  const degrees = useMemo(() => {
    const counts = new Map<string, number>();
    for (const edge of edges) for (const path of [edge.source, edge.target]) counts.set(path, (counts.get(path) ?? 0) + 1);
    return counts;
  }, [edges]);
  const candidate = hovered ?? selected;
  const highlight = candidate && positions.has(candidate) ? candidate : undefined;
  const related = useMemo(() => {
    const paths = new Set(highlight ? [highlight] : []);
    for (const edge of edges) {
      if (edge.source === highlight) paths.add(edge.target);
      if (edge.target === highlight) paths.add(edge.source);
    }
    return paths;
  }, [highlight, edges]);
  const visibleLabels = useMemo(() => {
    const shown = new Set<string>(), placed: { x: number; y: number; width: number }[] = [];
    const candidates = [...documents].sort((a, b) => Number(b.path === highlight) - Number(a.path === highlight) || Number(related.has(b.path)) - Number(related.has(a.path)) ||
      (degrees.get(b.path) ?? 0) - (degrees.get(a.path) ?? 0));
    for (const document of candidates) {
      if (transform.zoom < 0.55 && !related.has(document.path)) continue;
      const node = positions.get(document.path)!;
      const width = Array.from(document.title.slice(0, 24)).reduce((sum, letter) => sum + (letter.charCodeAt(0) > 255 ? 12 : 6.5), 0) * transform.zoom;
      const x = node.x * transform.zoom, y = node.y * transform.zoom;
      if (document.path !== highlight && placed.some(box => Math.abs(box.y - y) < 19 * transform.zoom && Math.abs(box.x - x) < (box.width + width) / 2 + 12)) continue;
      shown.add(document.path); placed.push({ x, y, width });
    }
    return shown;
  }, [documents, positions, related, degrees, transform.zoom, highlight]);
  const zoom = (amount: number) => setTransform(value => ({ ...value, zoom: clampZoom(value.zoom * amount) }));
  return <div className="yard-network-canvas" ref={frame}>
    <svg ref={svg} className="yard-source-network-graph" viewBox={`0 0 ${size.width} ${size.height}`} aria-label="文档关系图" role="group" tabIndex={0}
      data-dense={documents.length > 40 && transform.zoom < 1.3} data-labels={labels} data-dragging={!!drag.current}
      onPointerDown={event => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { x: event.clientX, y: event.clientY, origin: { x: transform.x, y: transform.y }, moved: false };
      }} onPointerMove={event => {
        const current = drag.current;
        if (!current) return;
        const x = event.clientX - current.x, y = event.clientY - current.y;
        if (Math.hypot(x, y) > 3) current.moved = true;
        if (current.path) {
          const path = current.path;
          setOverrides(value => new Map(value).set(path, { x: (current.origin.x + x / transform.zoom) / size.width,
            y: (current.origin.y + y / transform.zoom) / size.height }));
        } else setTransform(value => ({ ...value, x: current.origin.x + x, y: current.origin.y + y }));
      }} onPointerUp={event => {
        if (!drag.current) return;
        suppressClick.current = drag.current.moved;
        if (!drag.current.path && !drag.current.moved) select(undefined);
        drag.current = undefined;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
      }} onPointerCancel={() => { drag.current = undefined; }} onLostPointerCapture={() => { drag.current = undefined; }}
      onKeyDown={event => {
        if (event.target !== event.currentTarget) return;
        const directions: Record<string, [number, number]> = { ArrowLeft: [20, 0], ArrowRight: [-20, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] };
        const direction = directions[event.key];
        if (direction) {
          event.preventDefault(); const speed = event.shiftKey ? 4 : 1;
          setTransform(value => ({ ...value, x: value.x + direction[0] * speed, y: value.y + direction[1] * speed }));
        }
        if (event.key === '+' || event.key === '=') { event.preventDefault(); zoom(1.25); }
        if (event.key === '-') { event.preventDefault(); zoom(0.8); }
      }}>
      <desc>点击选择文档，双击或按 Enter 打开。拖动节点调整位置，拖动空白处平移，滚轮或加减键缩放。</desc>
      <defs><marker id={marker} markerWidth="6" markerHeight="6" refX="14" refY="3" orient="auto" markerUnits="userSpaceOnUse">
        <path d="M0 0 L6 3 L0 6" fill="none" stroke="context-stroke" /></marker></defs>
      <g transform={`translate(${size.width / 2 + transform.x} ${size.height / 2 + transform.y}) scale(${transform.zoom}) translate(${-size.width / 2} ${-size.height / 2})`}>
        {edges.map(edge => {
          const source = positions.get(edge.source), target = positions.get(edge.target);
          return source && target && <line key={edge.source + '\n' + edge.target} x1={source.x} y1={source.y} x2={target.x} y2={target.y}
            strokeWidth={linkWidth} data-highlight={edge.source === highlight || edge.target === highlight}
            data-dim={!!highlight && edge.source !== highlight && edge.target !== highlight} markerEnd={arrows ? `url(#${marker})` : undefined} />;
        })}
        {documents.map(document => {
          const node = positions.get(document.path)!;
          const degree = degrees.get(document.path) ?? 0;
          return <g key={document.path} role="button" tabIndex={0} aria-label={'选择文档 ' + document.title} aria-pressed={selected === document.path}
            transform={`translate(${node.x} ${node.y})`} data-selected={document.path === selected} data-related={related.has(document.path)}
            data-dim={!!highlight && !related.has(document.path)} data-label-visible={visibleLabels.has(document.path)}
            onPointerEnter={() => setHovered(document.path)} onPointerLeave={() => setHovered(undefined)}
            onFocus={() => setHovered(document.path)} onBlur={() => setHovered(undefined)}
            onPointerDown={event => {
              if (event.button !== 0) return;
              event.stopPropagation(); event.currentTarget.setPointerCapture(event.pointerId); suppressClick.current = false;
              drag.current = { x: event.clientX, y: event.clientY, origin: node, path: document.path, moved: false };
            }} onClick={() => { if (!suppressClick.current) select(document.path); suppressClick.current = false; }} onDoubleClick={() => open(document.path)}
            onKeyDown={event => {
              if (event.key === 'Enter') { event.preventDefault(); event.stopPropagation(); open(document.path); }
              if (event.key === ' ') { event.preventDefault(); event.stopPropagation(); select(document.path); }
            }}>
            <title>{document.title + '\n' + document.path}</title>
            <circle className="yard-network-node-hit" r={Math.max(14, nodeSize * 7)} />
            <circle className="yard-network-node" r={Math.min(10, 3.5 + Math.sqrt(degree) * 1.2) * nodeSize} style={{ fill: colors.get(document.path) }} />
            <text x={0} y={19 + nodeSize * 2} textAnchor="middle">{document.title.length > 24 ? document.title.slice(0, 23) + '…' : document.title}</text>
          </g>;
        })}
      </g>
    </svg>
    <div className="yard-network-zoom" role="group" aria-label="关系图缩放">
      <button type="button" aria-label="放大关系图" title="放大" onClick={() => zoom(1.25)}><Plus size={15} /></button>
      <button type="button" aria-label="缩小关系图" title="缩小" onClick={() => zoom(0.8)}><Minus size={15} /></button>
      <button type="button" aria-label="重置关系图" title="重置视图" onClick={() => { setTransform({ x: 0, y: 0, zoom: 1 }); setOverrides(new Map()); }}><Scan size={15} /></button>
    </div>
    <span className="yard-network-zoom-value" aria-label="缩放比例">{Math.round(transform.zoom * 100)}%</span>
  </div>;
}
