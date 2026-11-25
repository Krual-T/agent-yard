// Build only the pinned App's standalone tree model, without its application shell.
// @ts-expect-error The upstream snapshot ships compiled JavaScript without declarations.
import { Jvt, qvt } from '../../vendor/codex-app/26.1013.40934/webview/assets/app-initial-a68277f60b93.js';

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
  paths: readonly string[];
  initialExpandedPaths: readonly string[];
  initialSelectedPaths?: string[];
  onSelectionChange(paths: string[]): void;
  itemHeight: number;
  stickyFolders: boolean;
  search: boolean;
  unsafeCSS: string;
}

Jvt();
export const FileTree = qvt as new (options: TreeOptions) => NativeTreeModel;
