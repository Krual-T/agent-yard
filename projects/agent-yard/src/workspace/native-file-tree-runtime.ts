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
  render({ containerWrapper }: { containerWrapper: HTMLElement }) { this.root = containerWrapper; this.renderRows(); }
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
      row.style.cssText = `height:${this.options.itemHeight}px;padding-inline-start:${8 + depth * 16}px;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;cursor:pointer;`;
      row.textContent = (directory ? (this.expanded.has(clean) ? '⌄ ' : '› ') : '  ') + (clean.split('/').at(-1) || clean);
      row.addEventListener('click', () => { if (directory) { if (this.expanded.has(clean)) this.expanded.delete(clean); else this.expanded.add(clean); this.changed(); } else this.select(clean); });
      fragment.append(row); this.items.set(clean, new YardTreeItem(this, clean, directory));
    }
    this.root.replaceChildren(fragment);
  }
  private isVisible(path: string) { const clean = path.endsWith('/') ? path.slice(0, -1) : path, parts = clean.split('/'); for (let index = 1; index < parts.length; index++) if (!this.expanded.has(parts.slice(0, index).join('/'))) return false; return true; }
}
export const icons = { set: 'yard', spriteSheet: '', remap: {} };
export const FileTree = YardFileTree;
