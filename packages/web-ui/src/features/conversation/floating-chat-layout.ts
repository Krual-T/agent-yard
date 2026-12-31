export const floatingChatDocks = ['top-left', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as const;
export type FloatingChatDock = typeof floatingChatDocks[number];

export function floatingComposerBottomReserve({ dock, viewportWidth, minimized, composerHeight }: {
  dock: FloatingChatDock;
  viewportWidth: number;
  minimized: boolean;
  composerHeight: number;
}): number {
  const effectiveDock = viewportWidth < 640 ? 'bottom-center' : dock;
  if (effectiveDock.startsWith('top-')) return 0;
  if (minimized) return 68;
  const safeHeight = Number.isFinite(composerHeight) ? Math.max(0, composerHeight) : 0;
  return Math.ceil(safeHeight + 78);
}
