import { memo, useSyncExternalStore, type CSSProperties } from 'react';
import type { ActivityIconKey, ActivityIconPair } from '@agent-yard/agent-core';
import { activitySprites } from './activity-sprites.ts';
import { WorkspaceIcon, type WorkspaceIconName } from './workspace-icon.tsx';
import './activity-glyph.css';

const staticIconNames: Record<ActivityIconKey, WorkspaceIconName> = {
  runCommand: 'toolCommand',
  stopCommand: 'toolStop',
  searchFiles: 'toolFind',
  listFiles: 'project:folder',
  readFile: 'toolRead',
  readSkill: 'toolRead',
  readInternalKnowledge: 'toolRead',
  editFiles: 'project:edit',
  webSearchActivity: 'toolFind',
  searchWeb: 'project:globe',
  useComputer: 'toolComputer',
  useBrowser: 'toolBrowser',
  memory: 'toolRead',
  visualize: 'toolImage',
  contextCompaction: 'contextCompaction',
};

const reducedMotionQuery = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(callback: () => void) {
  const motion = matchMedia(reducedMotionQuery);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-motion'] });
  motion.addEventListener('change', callback);
  return () => {
    observer.disconnect();
    motion.removeEventListener('change', callback);
  };
}

function reducedMotionSnapshot() {
  const preference = document.documentElement.dataset.reducedMotion;
  return preference == null ? matchMedia(reducedMotionQuery).matches : preference === 'true';
}

function subscribeVisibility(callback: () => void) {
  document.addEventListener('visibilitychange', callback);
  return () => document.removeEventListener('visibilitychange', callback);
}

function visibilitySnapshot() {
  return typeof document !== 'undefined' && document.hidden;
}

/** Tool glyph with the webview's two-state contract: show `original` when the
 * item is idle, and swap to the looping `alternate` while it is active. The
 * animation is a Yard-authored monochrome spritesheet painted through an
 * alpha mask and stepped by CSS, mirroring the App's strip mechanism without
 * bundling upstream WebP assets. */
export const ActivityGlyph = memo(function ActivityGlyph({ icons, active = false, animateIcon = true, size = 16, className }: {
  icons: ActivityIconPair;
  active?: boolean;
  animateIcon?: boolean;
  size?: number;
  className?: string;
}) {
  const iconName = staticIconNames[icons.original];
  const reduced = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => false);
  const hidden = useSyncExternalStore(subscribeVisibility, visibilitySnapshot, () => false);
  const spec = icons.alternate ? activitySprites[icons.alternate] : undefined;
  if (!spec || reduced) return <WorkspaceIcon name={iconName} size={size} className={className} />;
  const showAnimated = active && animateIcon !== false;
  const style = {
    '--activity-icon-size': `${size}px`,
    '--activity-sprite': `url("${spec.url}")`,
    '--activity-columns': spec.columns,
    '--activity-rows': spec.rows,
    '--activity-row-duration': spec.rowDuration,
    '--activity-loop-duration': spec.loopDuration,
    '--activity-last-frame': `${(-(spec.columns - 1) / spec.columns * 100).toFixed(4)}%`,
  } as CSSProperties;
  return <span
    className={`yard-activity-glyph${className ? ' ' + className : ''}`}
    data-activity-icon={icons.original}
    data-activity-alternate={icons.alternate}
    data-active={showAnimated ? '' : undefined}
    data-paused={hidden ? '' : undefined}
    data-columns={spec.columns}
    data-rows={spec.rows}
    style={style}
  >
    <span className="yard-activity-glyph-static">
      <WorkspaceIcon name={iconName} size={size} />
    </span>
    <span className="yard-activity-glyph-animated" aria-hidden="true">
      <span className="yard-activity-glyph-viewport">
        <span className="yard-activity-glyph-rows">
          <span className="yard-activity-glyph-frames" />
        </span>
      </span>
    </span>
  </span>;
});
