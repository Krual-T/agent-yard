import { memo, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import type { ActivityAlternateIcon, ActivityIconKey, ActivityIconPair } from '@agent-yard/agent-core';
import { activityIcons } from '../assets/activity-icons.tsx';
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

function basePaths(name: keyof typeof activityIcons): ReactNode {
  return activityIcons[name].paths;
}

function AnimatedGlyph({ alternate, iconName, size, className, paused }: {
  alternate: ActivityAlternateIcon;
  iconName: WorkspaceIconName;
  size: number;
  className?: string;
  paused: boolean;
}) {
  const shared = {
    'data-yard-icon': iconName,
    'data-activity-glyph': alternate,
    ...(paused ? { 'data-paused': '' } : {}),
    width: size,
    height: size,
    fill: 'currentColor',
    className: `yard-activity-glyph yard-activity-glyph-${alternate}${className ? ' ' + className : ''}`,
    'aria-hidden': true,
    focusable: 'false',
  } as const;
  switch (alternate) {
    case 'code-thinking':
      return <svg {...shared} viewBox="0 0 16 16">
        {basePaths('toolCommand')}
        <rect className="yard-glyph-cursor" x="8.15" y="8.8" width="2.9" height="1.4" rx=".7" />
      </svg>;
    case 'search':
      return <svg {...shared} viewBox="0 0 16 16">
        {basePaths('toolFind')}
        <circle className="yard-glyph-lens" cx="7" cy="7" r="1.7" />
      </svg>;
    case 'code-searching':
      return <svg {...shared} viewBox="0 0 16 16">
        <rect x="2.6" y="3.2" width="10.8" height="9.6" rx="2" fill="none" stroke="currentColor" strokeWidth="1.1" />
        <rect x="4.8" y="5.3" width="6.4" height="1.1" rx=".55" />
        <rect x="4.8" y="7.4" width="5.2" height="1.1" rx=".55" />
        <rect x="4.8" y="9.5" width="3.6" height="1.1" rx=".55" />
        <rect className="yard-glyph-scan" x="4.3" y="4.8" width="7.4" height="1.7" rx=".85" />
      </svg>;
    case 'reading':
      return <svg {...shared} viewBox="0 0 20 20">
        {basePaths('toolRead')}
        <rect className="yard-glyph-scan" x="3.4" y="5.2" width="13.2" height="1.9" rx=".95" />
      </svg>;
    case 'internal-knowledge':
      return <svg {...shared} viewBox="0 0 20 20">
        {basePaths('toolRead')}
        <rect className="yard-glyph-scan" x="3.4" y="5.2" width="13.2" height="1.6" rx=".8" />
        <circle className="yard-glyph-pulse" cx="15.6" cy="13.5" r="1.2" />
      </svg>;
    case 'web-search':
      return <svg {...shared} viewBox="0 0 16 16">
        {basePaths('project:globe')}
        <g className="yard-glyph-orbit"><circle cx="8" cy="2.1" r="1.35" /></g>
      </svg>;
    case 'computer':
      return <svg {...shared} viewBox="0 0 16 16">
        {basePaths('toolComputer')}
        <path className="yard-glyph-pointer" d="M7.1 5.3l4.3 4.1-1.9.2.95 2.2-1.15.5-.95-2.2-1.35 1.25z" />
      </svg>;
    case 'memory':
      return <svg {...shared} viewBox="0 0 20 20">
        {basePaths('toolRead')}
        <circle className="yard-glyph-dot yard-glyph-dot-1" cx="7.2" cy="16.3" r="1.15" />
        <circle className="yard-glyph-dot yard-glyph-dot-2" cx="10" cy="16.3" r="1.15" />
        <circle className="yard-glyph-dot yard-glyph-dot-3" cx="12.8" cy="16.3" r="1.15" />
      </svg>;
  }
}

/** Tool glyph with the webview's two-state contract: show `original` when the
 * item is idle, and swap to the looping `alternate` while it is active. Motion
 * is skipped when the user prefers reduced motion and paused while the page is
 * hidden, matching the decorative animation play-state rules. */
export const ActivityGlyph = memo(function ActivityGlyph({ icons, active = false, animateIcon = true, size = 16, className }: {
  icons: ActivityIconPair;
  active?: boolean;
  animateIcon?: boolean;
  size?: number;
  className?: string;
}) {
  const iconName = staticIconNames[icons.original];
  const reduced = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.hidden);
  const alternate = active && animateIcon !== false ? icons.alternate : null;
  useEffect(() => {
    if (!alternate) return;
    const sync = () => setHidden(document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, [alternate]);
  if (!alternate || reduced) return <WorkspaceIcon name={iconName} size={size} className={className} />;
  return <AnimatedGlyph alternate={alternate} iconName={iconName} size={size} className={className} paused={hidden} />;
});
