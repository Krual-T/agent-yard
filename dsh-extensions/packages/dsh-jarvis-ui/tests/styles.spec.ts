import { describe, expect, it } from 'vitest'
import { transform } from 'lightningcss'
import { JARVIS_STYLES } from '../src/client/styles.ts'

describe('JARVIS Command Deck styles', () => {
  it('compile as browser CSS with the horizontal deck selectors intact', () => {
    const result = transform({
      filename: 'jarvis.css',
      code: Buffer.from(JARVIS_STYLES),
      minify: true,
    })
    const css = result.code.toString()
    expect(css.length).toBeGreaterThan(1_000)
    expect(css).toContain('jox2-command-deck')
    expect(css).toContain('composer-launcher')
  })

  it('keeps the Reader exclusive and skins blank-session selectors inside the input bay', () => {
    expect(JARVIS_STYLES).toContain('[data-conversation-view="jarvis"]:has(.jox2-communication-reader) [data-composer-seat]{visibility:hidden;pointer-events:none}')
    expect(JARVIS_STYLES).toContain('[data-composer-card] [data-conversation-hero-controls]')
    expect(JARVIS_STYLES).toContain('[data-conversation-hero-controls] button[aria-haspopup="menu"]')
    expect(JARVIS_STYLES).toContain('border-radius:0!important')
  })

  it('renders independent HUD cards plus one non-scrollable latest communication card', () => {
    expect(JARVIS_STYLES).toContain('.jox2-hud-card.is-overflow{visibility:hidden;pointer-events:none;transition:none}')
    expect(JARVIS_STYLES).not.toContain('.jox2-hud-card.is-back')
    expect(JARVIS_STYLES).not.toContain('.jox2-hud-card.depth-')
    expect(JARVIS_STYLES).not.toContain('.jox2-hud-card.is-front')
    expect(JARVIS_STYLES).toContain('.jox2-communication-card{width:min(30cqw,360px)')
    expect(JARVIS_STYLES).toContain('.jox2-communication-preview{display:-webkit-box;min-height:0;overflow:hidden')
    expect(JARVIS_STYLES).not.toContain('.jox2-process-deck')
  })

  it('keeps response and composer in one ancestor stacking context with layout-owned layers', () => {
    expect(JARVIS_STYLES).toContain('.jox2-root{position:relative;')
    expect(JARVIS_STYLES).not.toContain('.jox2-root{container-type:size;')
    expect(JARVIS_STYLES).toContain('.jox2-foreground-layer{container-type:size;position:absolute;inset:0;overflow:hidden;pointer-events:none}')
    expect(JARVIS_STYLES).toContain('.jox2-response{position:relative;')
    expect(JARVIS_STYLES).not.toContain('.jox2-response{position:absolute;z-index:')
    expect(JARVIS_STYLES).not.toMatch(/\[data-composer-seat\]\{z-index:/)
  })

  it('opens the Composer without clipping its upward trigger and menu overlays', () => {
    expect(JARVIS_STYLES).toContain('@keyframes jox2-deck-open{from{opacity:.2;filter:brightness(.64)}to{opacity:1;filter:none}}')
    expect(JARVIS_STYLES).not.toContain('@keyframes jox2-deck-open{from{opacity:.2;clip-path:')
  })

  it('focuses the in-progress task in orange and keeps completed green marks luminous', () => {
    expect(JARVIS_STYLES).toContain('@keyframes jox2-task-focus')
    expect(JARVIS_STYLES).toContain('.jox2-next-actions li.status-in_progress{')
    expect(JARVIS_STYLES).toContain('border-left-color:#ff9f43')
    expect(JARVIS_STYLES).toContain('animation:jox2-task-focus 2.4s ease-in-out infinite')
    expect(JARVIS_STYLES).toContain('scrollbar-width:thin;scrollbar-color:#21e6eaaa #031219;scrollbar-gutter:stable')
    expect(JARVIS_STYLES).toContain('.jox2-next-actions>ol::-webkit-scrollbar{width:7px}')
    expect(JARVIS_STYLES).toContain('.jox2-next-actions>ol::-webkit-scrollbar-thumb{border:1px solid #031219;border-radius:0')
    expect(JARVIS_STYLES).toContain('.jox2-next-actions li.status-completed{border-left-color:#51ffc2')
    expect(JARVIS_STYLES).toContain('text-decoration-color:#8affdd')
    expect(JARVIS_STYLES).toContain('text-decoration-thickness:2px')
    expect(JARVIS_STYLES).not.toContain('status-completed{border-left-color:#51ffc277;background:#51ffc208;opacity:.62}')
  })
})
