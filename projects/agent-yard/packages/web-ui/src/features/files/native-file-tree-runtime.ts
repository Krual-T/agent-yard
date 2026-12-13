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
  expand() { if (this.directory && this.tree.expanded.add(this.path)) this.tree.changed(); }
  select() { this.tree.select(this.path); }
  deselect() { this.tree.selected.delete(this.path); this.tree.renderRows(); }
}
class YardFileTree implements NativeTreeModel {
  paths: string[]; readonly expanded: Set<string>; readonly selected = new Set<string>();
  private root?: HTMLElement; private readonly listeners = new Set<() => void>(); private readonly items = new Map<string, YardTreeItem>();
  private readonly options: TreeOptions;
  constructor(options: TreeOptions) { this.options = options; this.paths = [...options.paths]; this.expanded = new Set(options.initialExpandedPaths); for (const path of options.initialSelectedPaths ?? []) this.selected.add(path); }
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
      [data-item-section=icon] { display: flex; flex: none; }
      [aria-expanded=true] svg { transform: rotate(90deg); }
      [data-item-section=content] { white-space: pre; overflow: hidden; text-overflow: ellipsis; }
    `;
    this.root = document.createElement('div');
    this.root.setAttribute('role', 'tree');
    shadow.append(style, this.root);
    containerWrapper.replaceChildren(host);
    this.renderRows();
  }
  cleanUp() { this.root?.replaceChildren(); this.root = undefined; this.listeners.clear(); this.items.clear(); }
  subscribe(listener: () => void) { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  getItem(path: string) { return this.items.get(path); }
  getSelectedPaths() { return [...this.selected]; }
  resetPaths(paths: readonly string[], options: { initialExpandedPaths: readonly string[] }) { this.paths = [...paths]; for (const path of options.initialExpandedPaths) this.expanded.add(path); this.renderRows(); }
  scrollToPath(path: string) { this.root?.querySelector<HTMLElement>(`[data-item-path="${CSS.escape(path)}"]`)?.scrollIntoView({ block: 'nearest' }); }
  select(path: string) { this.selected.clear(); this.selected.add(path); this.renderRows(); this.options.onSelectionChange([...this.selected]); }
  changed() { this.renderRows(); for (const listener of this.listeners) listener(); }
  renderRows() {
    if (!this.root) return; this.items.clear(); const fragment = document.createDocumentFragment();
    for (const path of this.paths.filter(path => this.isVisible(path))) {
      const directory = path.endsWith('/'), clean = directory ? path.slice(0, -1) : path, depth = clean ? clean.split('/').length - 1 : 0;
      const row = document.createElement('div'); row.setAttribute('role', 'treeitem'); row.dataset.itemPath = clean; row.dataset.itemType = directory ? 'directory' : 'file'; row.setAttribute('aria-selected', String(this.selected.has(clean)));
      row.style.height = this.options.itemHeight + 'px';
      row.style.paddingInlineStart = (3 + depth * 17) + 'px';
      row.tabIndex = 0;
      if (directory) row.setAttribute('aria-expanded', String(this.expanded.has(clean)));
      const icon = document.createElement('span'), label = document.createElement('span');
      icon.dataset.itemSection = 'icon';
      icon.setAttribute('aria-hidden', 'true');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', '12');
      svg.setAttribute('height', '12');
      svg.setAttribute('viewBox', '0 0 12 12');
      const shape = document.createElementNS(svg.namespaceURI, 'path');
      shape.setAttribute('d', directory ? 'M4 2.5 7.5 6 4 9.5' : 'M2 1h5l3 3v7H2z M7 1v3h3');
      shape.setAttribute('stroke', 'currentColor');
      shape.setAttribute('stroke-linecap', 'round');
      shape.setAttribute('stroke-linejoin', 'round');
      shape.setAttribute('fill', 'none');
      svg.append(shape);
      icon.append(svg);
      label.dataset.itemSection = 'content';
      label.textContent = clean.split('/').at(-1) || clean;
      row.append(icon, label);
      row.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          row.click();
          this.root?.querySelector<HTMLElement>(`[data-item-path="${CSS.escape(clean)}"]`)?.focus();
        }
      });
      row.addEventListener('click', () => { if (directory) { if (this.expanded.has(clean)) this.expanded.delete(clean); else this.expanded.add(clean); this.changed(); } else this.select(clean); });
      fragment.append(row); this.items.set(clean, new YardTreeItem(this, clean, directory));
    }
    this.root.replaceChildren(fragment);
  }
  private isVisible(path: string) { const clean = path.endsWith('/') ? path.slice(0, -1) : path, parts = clean.split('/'); for (let index = 1; index < parts.length; index++) if (!this.expanded.has(parts.slice(0, index).join('/'))) return false; return true; }
}
export const icons = { set: 'yard', spriteSheet: '', remap: {} };
export const FileTree = YardFileTree;
