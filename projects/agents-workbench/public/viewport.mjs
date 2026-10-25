// Keep this query in step with the responsive rules, including iPhone landscape.
export const mobileQuery = '(max-width:700px), (max-width:1000px) and (hover:none) and (pointer:coarse)';
export const isMobileLayout = () => matchMedia(mobileQuery).matches;
export const usesTouchInput = () => !navigator.platform.startsWith('Win') && matchMedia('(pointer:coarse)').matches;

export function followVisualViewport() {
  const root = document.documentElement;
  const viewport = window.visualViewport;
  let frame;
  function update() {
    frame = null;
    if (!isMobileLayout()) {
      root.style.removeProperty('--viewport-height');
      root.style.removeProperty('--viewport-top');
      root.removeAttribute('data-keyboard-open');
      return;
    }
    // Pinch zoom must keep the document's layout and the user's zoom intact.
    if (viewport && Math.abs(viewport.scale - 1) > .01) return;
    const focused = document.activeElement;
    const editing = focused?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(focused?.tagName);
    const keyboardOpen = Boolean(editing && viewport && window.innerHeight - viewport.height > 80);
    // iOS standalone can report an already-inset visual viewport. Let CSS fill
    // the screen unless a software keyboard actually needs the smaller bounds.
    if (viewport && !keyboardOpen) {
      root.style.removeProperty('--viewport-height');
      root.style.removeProperty('--viewport-top');
    } else {
      root.style.setProperty('--viewport-height', `${viewport?.height ?? window.innerHeight}px`);
      root.style.setProperty('--viewport-top', `${viewport?.offsetTop ?? 0}px`);
    }
    root.toggleAttribute('data-keyboard-open', keyboardOpen);
  }
  function schedule() {
    if (frame == null) frame = requestAnimationFrame(update);
  }
  for (const event of ['resize', 'pageshow']) window.addEventListener(event, schedule);
  for (const event of ['resize', 'scroll']) viewport?.addEventListener(event, schedule);
  for (const event of ['focusin', 'focusout']) document.addEventListener(event, schedule);
  update();
}
