import type { ActivityAlternateIcon } from '@agent-yard/agent-core';

export interface ActivitySpriteSpec {
  url: string;
  columns: number;
  rows: number;
  rowDuration: string;
  loopDuration: string;
}

const CELL = 16;
const stroke = (d: string, width = 1.3, extra = '') =>
  `<path d="${d}" fill="none" stroke="#000" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;

function svgSprite(columns: number, rows: number, frame: (index: number) => string) {
  const cells: string[] = [];
  for (let index = 0; index < columns * rows; index++) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    cells.push(`<g transform="translate(${column * CELL} ${row * CELL})">${frame(index)}</g>`);
  }
  const width = columns * CELL;
  const height = rows * CELL;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${cells.join('')}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const commandPrompt = stroke('M4.5 5.4L7 8l-2.5 2.6', 1.4);
const searchRing = `<circle cx="7" cy="7" r="4.1" fill="none" stroke="#000" stroke-width="1.3"/><path d="M10.1 10.1L13 13" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round"/>`;
const listShell = `<rect x="3" y="2.6" width="10" height="10.8" rx="1.8" fill="none" stroke="#000" stroke-width="1.15"/>`
  + stroke('M5 5.2h6M5 7h4.4M5 8.8h5.2', 1.1);
const openBook = stroke('M8 4.1C6.7 3.2 4.9 2.8 2.9 2.8v9.6c2.1 0 3.8.4 5.1 1.3 1.3-.9 3-1.3 5.1-1.3V2.8c-2 0-3.8.4-5.1 1.3Z', 1.1)
  + stroke('M8 4.1v9.6', 1);
const globeShell = `<circle cx="8" cy="8" r="5.6" fill="none" stroke="#000" stroke-width="1.15"/><ellipse cx="8" cy="8" rx="2.5" ry="5.6" fill="none" stroke="#000" stroke-width="1"/>`
  + stroke('M2.6 8h10.8', 1);
const monitorShell = `<rect x="1.8" y="2.4" width="12.4" height="8.4" rx="1.8" fill="none" stroke="#000" stroke-width="1.2"/>`
  + stroke('M6 13.6h4M8 10.8v2.8', 1.2);
const cursor = (x: number, y: number, scale = .85) =>
  `<path d="M0 0l3.4 3.1-1.5.2.8 1.7-.9.4-.8-1.7-1 1.1Z" fill="#000" transform="translate(${x} ${y}) scale(${scale})"/>`;
const scanLine = (y: number) =>
  `<path d="M3.8 ${y.toFixed(2)}H7.1M8.9 ${y.toFixed(2)}H12.2" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round"/>`;

/** Yard-authored monochrome sprites. The UI paints them as alpha masks over
 * `background-color: currentColor`, the same frame-strip mechanism the App
 * uses, without bundling or reading any upstream WebP asset. */
export const activitySprites: Record<ActivityAlternateIcon, ActivitySpriteSpec> = {
  'code-thinking': {
    columns: 12, rows: 1, rowDuration: '1.66667s', loopDuration: '1.66667s',
    url: svgSprite(12, 1, index => {
      const width = 0.9 + (index % 6) * 0.65;
      return commandPrompt
        + `<path d="M8.5 10.4h${width.toFixed(2)}" fill="none" stroke="#000" stroke-width="1.5" stroke-linecap="round"/>`;
    }),
  },
  search: {
    columns: 10, rows: 1, rowDuration: '.4s', loopDuration: '.4s',
    url: svgSprite(10, 1, index => {
      const cx = 5.2 + index * 0.36;
      const ry = 1.45 + 0.3 * Math.sin((index / 10) * Math.PI);
      return `${searchRing}<ellipse cx="${cx.toFixed(2)}" cy="7" rx="1.05" ry="${ry.toFixed(2)}" fill="#000"/>`;
    }),
  },
  'code-searching': {
    columns: 12, rows: 1, rowDuration: '1.2s', loopDuration: '1.2s',
    url: svgSprite(12, 1, index => {
      const y = 4.2 + (index % 6) * 0.9;
      return `${listShell}<rect x="4.6" y="${y.toFixed(2)}" width="6.8" height="1.25" rx=".6" fill="#000"/>`;
    }),
  },
  reading: {
    columns: 12, rows: 1, rowDuration: '.6s', loopDuration: '.6s',
    url: svgSprite(12, 1, index => {
      const y = 4.2 + (index / 11) * 7.4;
      return `${openBook}${scanLine(y)}`;
    }),
  },
  'internal-knowledge': {
    columns: 12, rows: 1, rowDuration: '1.2s', loopDuration: '1.2s',
    url: svgSprite(12, 1, index => {
      const y = 4.1 + (index % 6) * 1.25;
      const r = 1.0 + 0.55 * ((index % 4) / 3);
      return `${openBook}${scanLine(y)}<circle cx="13.2" cy="3.2" r="${r.toFixed(2)}" fill="#000"/>`;
    }),
  },
  'web-search': {
    columns: 12, rows: 1, rowDuration: '1.66667s', loopDuration: '1.66667s',
    url: svgSprite(12, 1, index => {
      const angle = (index / 12) * Math.PI * 2 - Math.PI / 2;
      const cx = 8 + 5.6 * Math.cos(angle);
      const cy = 8 + 5.6 * Math.sin(angle);
      return `${globeShell}<circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="1.25" fill="#000"/>`;
    }),
  },
  computer: {
    columns: 10, rows: 2, rowDuration: '1.5s', loopDuration: '3s',
    url: svgSprite(10, 2, index => {
      const column = index % 10;
      if (index < 10) {
        const x = 4.2 + (column / 9) * 5.8;
        const y = 4.1 + Math.abs(Math.sin((column / 9) * Math.PI * 2)) * 2.7;
        return monitorShell + cursor(x, y);
      }
      const x = 8.6;
      const y = 6.0;
      const radius = 0.7 + (column / 9) * 2.3;
      return monitorShell + cursor(x, y)
        + `<circle cx="${x}" cy="${y}" r="${radius.toFixed(2)}" fill="none" stroke="#000" stroke-width="${(1.15 - column * 0.06).toFixed(2)}"/>`;
    }),
  },
  memory: {
    columns: 12, rows: 1, rowDuration: '1.5s', loopDuration: '1.5s',
    url: svgSprite(12, 1, index => {
      const phase = index % 3;
      const dots = [0, 1, 2].map(dot =>
        `<circle cx="${6 + dot * 2}" cy="13.6" r="${dot === phase ? 1.35 : 0.85}" fill="#000"/>`).join('');
      return openBook + dots;
    }),
  },
};
