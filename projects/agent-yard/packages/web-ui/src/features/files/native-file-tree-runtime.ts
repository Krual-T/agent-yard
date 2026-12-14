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
      [data-item-section=icon] { display: flex; flex: none; }
      [aria-expanded=true] svg { transform: rotate(90deg); }
      [aria-expanded] use { transform: rotate(-90deg); transform-origin: center; }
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
      const glyph = this.options.icons.resolveIcon(directory ? 'file-tree-icon-chevron' : 'file-tree-icon-file', clean);
      svg.setAttribute('width', directory ? '12' : '16');
      svg.setAttribute('height', directory ? '12' : '16');
      const use = document.createElementNS(svg.namespaceURI, 'use');
      use.setAttribute('href', '#' + glyph.name);
      svg.append(use);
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
