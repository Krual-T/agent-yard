import type { ActivityAlternateIcon } from '@agent-yard/agent-core';

export interface ActivitySpriteSpec {
  /** Same-origin sprite under `public/`, copied from App 26.1212.32238. */
  url: string;
  columns: number;
  rows: number;
  /** Duration of one row sweep; `loopDuration` covers the whole strip. */
  rowDuration: string;
  loopDuration: string;
}

export type ActivitySpriteIcon = Exclude<ActivityAlternateIcon, 'search'>;

/** Official activity spritesheets from App 26.1212.32238. Each cell is 64×64;
 * the UI paints the strip at 16px per cell through `currentColor` + mask. */
export const activitySprites: Record<ActivitySpriteIcon, ActivitySpriteSpec> = {
  'code-searching': {
    columns: 120, rows: 1, rowDuration: '1.2s', loopDuration: '1.2s',
    url: '/activity/code-searching.fade018155.webp',
  },
  'code-thinking': {
    columns: 100, rows: 1, rowDuration: '1.66667s', loopDuration: '1.66667s',
    url: '/activity/code-thinking.7b4edd406a.webp',
  },
  computer: {
    columns: 90, rows: 2, rowDuration: '1.5s', loopDuration: '3s',
    url: '/activity/computer.a9bac71475.webp',
  },
  'deep-research': {
    columns: 100, rows: 1, rowDuration: '1s', loopDuration: '1s',
    url: '/activity/deep-research.9983e01080.webp',
  },
  history: {
    columns: 90, rows: 1, rowDuration: '1.5s', loopDuration: '1.5s',
    url: '/activity/history.5597dcd753.webp',
  },
  'image-generation': {
    columns: 100, rows: 4, rowDuration: '1s', loopDuration: '4s',
    url: '/activity/image-generation.cd27d84510.webp',
  },
  'image-scanning': {
    columns: 100, rows: 1, rowDuration: '1.66667s', loopDuration: '1.66667s',
    url: '/activity/image-scanning.a22d32ccff.webp',
  },
  'internal-knowledge': {
    columns: 120, rows: 1, rowDuration: '1.2s', loopDuration: '1.2s',
    url: '/activity/internal-knowledge.c7b7053610.webp',
  },
  memory: {
    columns: 90, rows: 1, rowDuration: '1.5s', loopDuration: '1.5s',
    url: '/activity/memory.e803e1f77a.webp',
  },
  navigate: {
    columns: 90, rows: 1, rowDuration: '1.5s', loopDuration: '1.5s',
    url: '/activity/navigate.7cdafb310a.webp',
  },
  reading: {
    columns: 90, rows: 1, rowDuration: '.6s', loopDuration: '.6s',
    url: '/activity/memory.e803e1f77a.webp',
  },
  'web-search': {
    columns: 100, rows: 1, rowDuration: '1.66667s', loopDuration: '1.66667s',
    url: '/activity/web-search.4a0a14a1ff.webp',
  },
};

/** Upstream `search` is not a WebP strip: it paints ten inline SVG lens frames
 * (radius per frame) and steps the strip one cell at a time. */
export const searchLensFrames = [3.91, 3.83, 3.71, 3.56, 3.37, 3.11, 2.77, 2.32, 1.65, .04];
