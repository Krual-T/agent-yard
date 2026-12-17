import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import type { ActivityIconKey, ActivityIconPair } from '@agent-yard/agent-core';
import { activitySprites, searchLensFrames } from './activity-sprites.ts';
import { WorkspaceIcon, type WorkspaceIconName } from './workspace-icon.tsx';
import './activity-glyph.css';

type GlyphStyle = CSSProperties & Record<`--activity-${string}`, string | number>;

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

/** Mirror the webview's `new Image(); image.decode()` preload: keep the
 * static glyph visible until the strip can paint without a blank frame. */
function useDecodedSprite(url: string | undefined, enabled: boolean) {
  const [readyUrl, setReadyUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!enabled || !url) return;
    let current = true;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.src = url;
    image.decode().then(() => { if (current) setReadyUrl(url); }, () => {});
    return () => { current = false; };
  }, [enabled, url]);
  return url != null && readyUrl === url;
}

const SEARCH_LENS_WIDTH = 16 * searchLensFrames.length;

function SearchLens() {
  return <svg className="yard-activity-search-lens" viewBox={`0 0 ${SEARCH_LENS_WIDTH} 16`}
    width={SEARCH_LENS_WIDTH} height={16} fill="none" stroke="currentColor"
    strokeWidth="1.05" strokeLinecap="round" aria-hidden="true" focusable="false">
    {searchLensFrames.map((radius, index) => <path key={index}
      transform={`translate(${16 * index + 7} 7) rotate(45)`}
      d={`M4 0A4 ${radius} 0 1 0 -4 0A4 ${radius} 0 1 0 4 0Z M4 0H8`} />)}
  </svg>;
}

/** Tool glyph with the webview's two-state contract: show `original` when the
 * item is idle, and swap to the looping `alternate` while it is active. The
 * animated layer uses the official App spritesheets/keyframes (or the inline
 * SVG lens strip for `search`) painted through `currentColor` + alpha mask. */
export const ActivityGlyph = memo(function ActivityGlyph({ icons, active = false, animateIcon = true, size = 16, className }: {
  icons: ActivityIconPair;
  active?: boolean;
  animateIcon?: boolean;
  size?: number;
  className?: string;
}) {
  const iconName = staticIconNames[icons.original];
  const alternate = icons.alternate;
  const reduced = useSyncExternalStore(subscribeReducedMotion, reducedMotionSnapshot, () => false);
  const hidden = useSyncExternalStore(subscribeVisibility, visibilitySnapshot, () => false);
  const showRequested = active && animateIcon !== false;
  const isSearch = alternate === 'search';
  const spec = alternate && alternate !== 'search' ? activitySprites[alternate] : undefined;
  const spriteReady = useDecodedSprite(spec?.url, showRequested && !reduced);
  const framesRef = useRef<HTMLSpanElement>(null);
  const [readingPlayed, setReadingPlayed] = useState(false);
  const [readingSettled, setReadingSettled] = useState(false);
  const isReading = alternate === 'reading';
  const finishingReading = isReading && readingPlayed && !active && !readingSettled && !reduced && spriteReady;

  useEffect(() => {
    if (active) setReadingSettled(false);
    if (active && isReading && spriteReady) setReadingPlayed(true);
  }, [active, isReading, spriteReady]);

  // The webview lets a reading loop finish its current turn, then freezes on
  // the last frame before swapping back to the static glyph.
  useLayoutEffect(() => {
    if (!finishingReading) return;
    const element = framesRef.current;
    const animation = element?.getAnimations?.()[0];
    const effect = animation?.effect;
    const currentTime = animation?.currentTime;
    if (!animation || !effect || typeof currentTime !== 'number' ||
        animation.playState !== 'running' || element?.ownerDocument.hidden) {
      setReadingSettled(true);
      return;
    }
    const timing = effect.getTiming();
    const duration = timing.duration;
    const delay = timing.delay ?? 0;
    if (typeof duration !== 'number' || duration <= 0) {
      setReadingSettled(true);
      return;
    }
    const end = Math.ceil(currentTime / duration) * duration;
    effect.updateTiming({ iterations: (end - delay) / duration, fill: 'forwards' });
    let live = true;
    let frozen = false;
    const freeze = () => {
      if (!live || frozen) return;
      frozen = true;
      animation.pause();
      animation.currentTime = end;
      setReadingSettled(true);
    };
    animation.finished.then(freeze, freeze);
    const timeout = window.setTimeout(freeze, end - currentTime + 50);
    return () => {
      live = false;
      window.clearTimeout(timeout);
      if (!frozen) effect.updateTiming({ iterations: Infinity, fill: 'none' });
    };
  }, [finishingReading]);

  if (!alternate || reduced || (!isSearch && !spec)) {
    return <WorkspaceIcon name={iconName} size={size} className={className} />;
  }

  const showAnimated = isSearch ? showRequested : (showRequested && spriteReady) || finishingReading;
  const style: GlyphStyle = isSearch ? {
    '--activity-icon-size': `${size}px`,
  } : {
    '--activity-icon-size': `${size}px`,
    '--activity-sprite': `url("${spec!.url}")`,
    '--activity-columns': spec!.columns,
    '--activity-rows': spec!.rows,
    '--activity-row-duration': spec!.rowDuration,
    '--activity-loop-duration': spec!.loopDuration,
  };

  return <span
    className={`yard-activity-glyph${isSearch ? ' yard-activity-glyph-search' : ''}${className ? ' ' + className : ''}`}
    data-activity-icon={icons.original}
    data-activity-alternate={alternate}
    data-active={showAnimated ? '' : undefined}
    data-paused={hidden ? '' : undefined}
    data-columns={spec?.columns}
    data-rows={spec?.rows}
    style={style}
  >
    <span className="yard-activity-glyph-static">
      <WorkspaceIcon name={iconName} size={size} />
    </span>
    <span className="yard-activity-glyph-animated" aria-hidden="true">
      {isSearch ? <span className="yard-activity-search-strip">
        <WorkspaceIcon name={iconName} size={size} />
        <SearchLens />
      </span> : <span className="yard-activity-glyph-viewport">
        <span className="yard-activity-glyph-rows">
          <span ref={framesRef} className="yard-activity-glyph-frames" />
        </span>
      </span>}
    </span>
  </span>;
});
