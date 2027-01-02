import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { floatingComposerBottomReserve } from '../../packages/web-ui/src/features/conversation/floating-chat-layout.ts';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

test('floatingComposerBottomReserve reserves bottom scroll runway only when docked at the bottom', () => {
  // Bottom docks reserve composer height + header/margin clearance, or 68px when minimized.
  assert.equal(
    floatingComposerBottomReserve({ dock: 'bottom-center', viewportWidth: 1440, minimized: false, composerHeight: 46 }),
    124,
  );
  assert.equal(
    floatingComposerBottomReserve({ dock: 'bottom-left', viewportWidth: 1440, minimized: false, composerHeight: 58.2 }),
    137,
  );
  assert.equal(
    floatingComposerBottomReserve({ dock: 'bottom-right', viewportWidth: 1440, minimized: true, composerHeight: 120 }),
    68,
  );

  // Desktop top docks float at the top of the viewport, so bottom reserve is 0.
  assert.equal(
    floatingComposerBottomReserve({ dock: 'top-left', viewportWidth: 1440, minimized: false, composerHeight: 46 }),
    0,
  );
  assert.equal(
    floatingComposerBottomReserve({ dock: 'top-right', viewportWidth: 640, minimized: true, composerHeight: 46 }),
    0,
  );

  // Below 640px, FloatingChat forces bottom-center regardless of saved top dock.
  assert.equal(
    floatingComposerBottomReserve({ dock: 'top-left', viewportWidth: 639, minimized: false, composerHeight: 46 }),
    124,
  );
  assert.equal(
    floatingComposerBottomReserve({ dock: 'top-right', viewportWidth: 390, minimized: true, composerHeight: 46 }),
    68,
  );

  // Defensive clamping for zero/negative/non-finite heights.
  assert.equal(
    floatingComposerBottomReserve({ dock: 'bottom-center', viewportWidth: 1280, minimized: false, composerHeight: -10 }),
    78,
  );
  assert.equal(
    floatingComposerBottomReserve({ dock: 'bottom-center', viewportWidth: 1280, minimized: false, composerHeight: Number.NaN }),
    78,
  );
});

test('full-view floating composer styles do not clip outer tool panels or add an ACP bottom chin', async () => {
  const workspaceCss = await readFile(join(repoRoot, 'packages/web-ui/src/app/workspace.css'), 'utf8');
  const acpCss = await readFile(join(repoRoot, 'packages/web-ui/src/features/acp/acp-conversation.css'), 'utf8');

  assert.equal(
    /\.yard-source-sidechat\[data-main-composer="true"\]\s*>\s*\.yard-source-tool-panel\s*\{[^}]*padding(?:-block(?:-end)?|-bottom)\s*:/m.test(workspaceCss),
    false,
    'outer .yard-source-tool-panel must not use bottom padding that clips the full-screen viewport into a pedestal',
  );

  for (const innerSelector of [
    '.yard-file-editor .cm-content',
    '.yard-source-file-markdown',
    '.yard-source-text-scroll .yard-source-file-text',
    '.yard-source-pdf-viewport',
  ]) {
    assert.equal(
      workspaceCss.includes(innerSelector) && workspaceCss.includes('--right-panel-composer-overlay-reserve'),
      true,
      `inner scrollable content (${innerSelector}) must absorb --right-panel-composer-overlay-reserve`,
    );
  }

  const baseWrapMargin = /\.yard-acp-composer-wrap\s*\{[^}]*margin-bottom:\s*([^;}\s]+)/m.exec(acpCss)?.[1];
  const hasBaseBottomChin = baseWrapMargin !== undefined && baseWrapMargin !== '0' && baseWrapMargin !== '0px';
  assert.equal(
    hasBaseBottomChin && !/\.yard-source-main\[data-floating-chat\]\s+\.yard-acp-composer-wrap\s*\{[^}]*margin-bottom:\s*0\b/m.test(acpCss),
    false,
    'ACP composer form inside floating chat must not add a bottom margin chin so the pill stays vertically balanced',
  );

  assert.match(
    workspaceCss,
    /\.yard-source-main\[data-floating-chat\]\[data-floating-presentation=compact\][\s\S]*?\[data-composer-body\]\s*\{[^}]*padding:\s*8px 12px;/m,
    'compact floating composer body uses symmetric 8px vertical padding around its 28px controls (8 + 28 + 8 = 44px)',
  );
  assert.match(
    workspaceCss,
    /\[data-composer-input\]\s*\{[^}]*padding:\s*2px 4px;/m,
    'compact floating composer input pads its 24px text line by 2px top/bottom so single-line text centers on the 28px control axis',
  );
});
