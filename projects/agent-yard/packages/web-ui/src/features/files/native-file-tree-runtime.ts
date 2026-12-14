import { createFileTreeIconResolver, getBuiltInSpriteSheet } from '@pierre/trees';

export interface NativeTreeItem {
  isDirectory(): boolean;
  isExpanded(): boolean;
  expand(): void;
  select(): void;
  deselect(): void;
}
export interface NativeTreeModel {
  render(options: { containerWrapper: HTMLElement }): void;
  cleanUp(): void;
  subscribe(listener: () => void): () => void;
  getItem(path: string): NativeTreeItem | undefined;
  getSelectedPaths(): string[];
  resetPaths(paths: readonly string[], options: { initialExpandedPaths: readonly string[] }): void;
  scrollToPath(path: string, options: { offset: 'nearest' }): void;
}
interface TreeOptions {
  paths: readonly string[]; initialExpandedPaths: readonly string[]; initialSelectedPaths?: string[];
  onSelectionChange(paths: string[]): void; itemHeight: number; stickyFolders: boolean; search: boolean; unsafeCSS: string; icons: typeof icons;
}
class YardTreeItem implements NativeTreeItem {
  private readonly tree: YardFileTree; readonly path: string; readonly directory: boolean;
  constructor(tree: YardFileTree, path: string, directory: boolean) { this.tree = tree; this.path = path; this.directory = directory; }
  isDirectory() { return this.directory; }
  isExpanded() { return this.tree.expanded.has(this.path); }
  expand() { if (this.directory && !this.isExpanded()) { this.tree.expanded.add(this.path); this.tree.changed(); } }
  select() { this.tree.select(this.path); }
  deselect() { this.tree.selected.delete(this.path); this.tree.renderRows(); }
}
// Directory responses arrive independently. Preserve each listing's sibling order,
// then visit children directly below their parent, including implicit search ancestors.
export function treePaths(paths: readonly string[]) {
  const children = new Map<string, Set<string>>();
  function add(path: string) {
    const parent = path.slice(0, path.lastIndexOf('/', path.length - 2) + 1);
    if (!children.has(parent)) children.set(parent, new Set());
    children.get(parent)!.add(path);
  }
  for (const path of paths) if (path) add(path);
  for (const parent of children.keys()) if (parent) add(parent);
  const ordered: string[] = [];
  function visit(parent: string) {
    for (const path of children.get(parent) ?? []) {
      ordered.push(path);
      if (path.endsWith('/')) visit(path);
    }
  }
  visit('');
  return ordered;
}

class YardFileTree implements NativeTreeModel {
  paths: string[]; readonly expanded: Set<string>; readonly selected = new Set<string>();
  private root?: HTMLElement; private readonly listeners = new Set<() => void>(); private readonly items = new Map<string, YardTreeItem>();
  private readonly options: TreeOptions;
  constructor(options: TreeOptions) { this.options = options; this.paths = treePaths(options.paths); this.expanded = new Set(options.initialExpandedPaths); for (const path of options.initialSelectedPaths ?? []) this.selected.add(path); }
  render({ containerWrapper }: { containerWrapper: HTMLElement }) {
    const host = document.createElement('file-tree-container');
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = this.options.unsafeCSS + `
      :host { overflow: auto; scrollbar-width: thin; }
      [role=tree] { --trees-item-row-gap: var(--trees-item-row-gap-override); line-height: 1.4; font-size: var(--trees-font-size-override); font-weight: 400; }
      [role=treeitem] { display: flex; align-items: center; gap: var(--trees-item-row-gap); border-radius: 6px; }
      [role=treeitem]:hover { background: var(--trees-bg-muted-override); }
      [aria-selected=true] { background: var(--trees-selected-bg-override); color: var(--trees-selected-fg-override); }
      [role=treeitem]:focus-visible { outline: 2px solid var(--trees-focus-ring-color-override); outline-offset: -2px; }
      [data-item-section=icon] { display: grid; place-items: center; flex: none; width: 16px; color: #84848a; }
      [aria-selected=true] [data-item-section=icon] { color: var(--trees-selected-fg-override); }
      :is([data-icon-token=default], [data-icon-token=text]) { color: light-dark(#84848a, #adadb1); }
      :is([data-icon-token=npm], [data-icon-token=postcss], [data-icon-token=ruby], [data-icon-token=svelte], [data-icon-token=yml]) { color: light-dark(#d52c36, #ff6762); }
      :is([data-icon-token=claude], [data-icon-token=html], [data-icon-token=json], [data-icon-token=rust], [data-icon-token=svg], [data-icon-token=swift], [data-icon-token=zig], [data-icon-token=zip]) { color: light-dark(#d47628, #ffa359); }
      :is([data-icon-token=babel], [data-icon-token=browserslist], [data-icon-token=javascript]) { color: light-dark(#d5a910, #ffd452); }
      :is([data-icon-token=bash], [data-icon-token=markdown], [data-icon-token=svgo], [data-icon-token=vue]) { color: light-dark(#199f43, #5ecc71); }
      :is([data-icon-token=mcp], [data-icon-token=prettier], [data-icon-token=table]) { color: light-dark(#17a5af, #64d1db); }
      :is([data-icon-token=go], [data-icon-token=react], [data-icon-token=tailwind]) { color: light-dark(#1ca1c7, #68cdf2); }
      :is([data-icon-token=biome], [data-icon-token=c], [data-icon-token=cpp], [data-icon-token=docker], [data-icon-token=python], [data-icon-token=typescript], [data-icon-token=vscode], [data-icon-token=webpack]) { color: light-dark(#1a85d4, #69b1ff); }
      :is([data-icon-token=bootstrap], [data-icon-token=css], [data-icon-token=eslint], [data-icon-token=terraform], [data-icon-token=wasm]) { color: light-dark(#693acf, #9d6afb); }
      :is([data-icon-token=astro], [data-icon-token=database], [data-icon-token=vite]) { color: light-dark(#a631be, #d568ea); }
      :is([data-icon-token=graphql], [data-icon-token=image], [data-icon-token=sass]) { color: light-dark(#d32a61, #ff678d); }
      :is([data-icon-token=bun]) { color: light-dark(#594c5b, #79697b); }
      [aria-expanded=true] svg { transform: rotate(90deg); }
      [data-icon-sprite] { position: absolute; }
      [data-item-section=content] { white-space: pre; overflow: hidden; text-overflow: ellipsis; }
    `;
    this.root = document.createElement('div');
    this.root.setAttribute('role', 'tree');
    const sprite = document.createElement('template');
    sprite.innerHTML = getBuiltInSpriteSheet('complete');
    shadow.append(style, sprite.content, this.root);
    containerWrapper.replaceChildren(host);
    this.renderRows();
  }
  cleanUp() { this.root?.replaceChildren(); this.root = undefined; this.listeners.clear(); this.items.clear(); }
  subscribe(listener: () => void) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  getItem(path: string) { return this.items.get(path); }
  getSelectedPaths() { return [...this.selected]; }
  resetPaths(paths: readonly string[], options: { initialExpandedPaths: readonly string[] }) { this.paths = treePaths(paths); this.expanded.clear(); for (const path of options.initialExpandedPaths) this.expanded.add(path); this.renderRows(); }
  scrollToPath(path: string) { this.root?.querySelector<HTMLElement>(`[data-item-path="${CSS.escape(path)}"]`)?.scrollIntoView({ block: 'nearest' }); }
  select(path: string) { this.selected.clear(); this.selected.add(path); this.renderRows(); this.options.onSelectionChange([...this.selected]); }
  changed() { this.renderRows(); for (const listener of this.listeners) listener(); }
  renderRows() {
    if (!this.root) return;
    const focused = (this.root.getRootNode() as ShadowRoot).activeElement?.getAttribute('data-item-path');
    this.items.clear();
    const fragment = document.createDocumentFragment();
    for (const path of this.paths) {
      const directory = path.endsWith('/'), clean = directory ? path.slice(0, -1) : path, depth = clean ? clean.split('/').length - 1 : 0;
      this.items.set(clean, new YardTreeItem(this, clean, directory));
      if (!this.isVisible(path)) continue;
      const row = document.createElement('div'); row.setAttribute('role', 'treeitem'); row.dataset.itemPath = clean; row.dataset.itemType = directory ? 'directory' : 'file'; row.setAttribute('aria-selected', String(this.selected.has(clean)));
      row.style.height = this.options.itemHeight + 'px';
      row.style.paddingInlineStart = (3 + depth * 17) + 'px';
      row.tabIndex = 0;
      row.setAttribute('aria-level', String(depth + 1));
      if (directory) row.setAttribute('aria-expanded', String(this.expanded.has(clean)));
      const icon = document.createElement('span'), label = document.createElement('span');
      icon.dataset.itemSection = 'icon';
      icon.setAttribute('aria-hidden', 'true');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const size = directory ? '12' : '16';
      svg.setAttribute('width', size);
      svg.setAttribute('height', size);
      if (directory) {
        svg.setAttribute('viewBox', '0 0 12 12');
        const arrow = document.createElementNS(svg.namespaceURI, 'path');
        arrow.setAttribute('d', 'M5 9 7.82 6.18Q8 6 7.82 5.82L5 3');
        arrow.setAttribute('stroke', 'currentColor');
        arrow.setAttribute('stroke-width', '.8');
        arrow.setAttribute('stroke-linecap', 'round');
        arrow.setAttribute('fill', 'none');
        svg.append(arrow);
      } else {
        const glyph = this.options.icons.resolveIcon('file-tree-icon-file', clean);
        if (glyph.token) svg.dataset.iconToken = glyph.token;
        const use = document.createElementNS(svg.namespaceURI, 'use');
        use.setAttribute('href', '#' + glyph.name);
        svg.append(use);
      }
      icon.append(svg);
      label.dataset.itemSection = 'content';
      label.textContent = clean.split('/').at(-1) || clean;
      row.append(icon, label);
      row.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        let target: Element | null | undefined;
        switch (event.key) {
          case 'Enter': case ' ': row.click(); break;
          case 'ArrowDown': target = row.nextElementSibling; break;
          case 'ArrowUp': target = row.previousElementSibling; break;
          case 'ArrowRight':
            if (directory && !this.expanded.has(clean)) row.click();
            else if (directory && row.nextElementSibling?.getAttribute('aria-level') === String(depth + 2)) target = row.nextElementSibling;
            break;
          case 'ArrowLeft':
            if (directory && this.expanded.has(clean)) row.click();
            else if (depth) target = this.rowFor(clean.slice(0, clean.lastIndexOf('/')));
            break;
          default: return;
        }
        event.preventDefault();
        if (target instanceof HTMLElement) target.focus();
      });
      row.addEventListener('click', () => { if (directory) { if (this.expanded.has(clean)) this.expanded.delete(clean); else this.expanded.add(clean); this.changed(); } else this.select(clean); });
      fragment.append(row);
    }
    this.root.replaceChildren(fragment);
    if (focused) this.rowFor(focused)?.focus({ preventScroll: true });
  }
  private rowFor(path: string) { return this.root?.querySelector<HTMLElement>(`[data-item-path="${CSS.escape(path)}"]`); }
  private isVisible(path: string) { const clean = path.endsWith('/') ? path.slice(0, -1) : path, parts = clean.split('/'); for (let index = 1; index < parts.length; index++) if (!this.expanded.has(parts.slice(0, index).join('/'))) return false; return true; }
}
export const icons = createFileTreeIconResolver({ set: 'complete' });
export const FileTree = YardFileTree;
