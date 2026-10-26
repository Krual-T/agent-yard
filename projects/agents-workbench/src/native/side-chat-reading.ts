// The pinned renderer's Activity hides the timeline before its scroll cleanup
// reads it. Keep the last visible offset and restore it after native layout.
const storageKey = 'workbench-chat-reading-v1';
export function preserveReadingPosition(root: HTMLElement | Document, key: string,
  accepts: (element: HTMLElement) => boolean = () => true) {
  const positions = () => JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<string, number>;
  let offset: number | undefined = positions()[key];
  let restoring = offset !== undefined;
  let restoreFrame = 0, saveFrame = 0;
  let dirty = false;
  const save = () => {
    if (!dirty || offset === undefined) return;
    localStorage.setItem(storageKey, JSON.stringify({ ...positions(), [key]: offset }));
    dirty = false;
  };
  const observer = new MutationObserver(restore);
  function settle() {
    restoring = false;
    cancelAnimationFrame(restoreFrame);
    observer.disconnect();
  }
  function restore() {
    if (!restoring) return;
    cancelAnimationFrame(restoreFrame);
    restoreFrame = requestAnimationFrame(() => {
      const scroller = Array.from(root.querySelectorAll<HTMLElement>('.thread-scroll-container'))
        .find(element => accepts(element) && element.clientHeight > 0 && element.scrollHeight - element.clientHeight >= offset! - 1);
      if (!scroller) return;
      scroller.scrollTop = offset!;
      restoreFrame = requestAnimationFrame(settle);
    });
  }
  function scrolled(event: Event) {
    const element = event.target;
    if (restoring || !(element instanceof HTMLElement) || !element.matches('.thread-scroll-container') ||
        !accepts(element) || element.clientHeight === 0) return;
    offset = element.scrollTop;
    dirty = true;
    cancelAnimationFrame(saveFrame);
    saveFrame = requestAnimationFrame(save);
  }
  function userNavigation(event: Event) {
    // User input takes precedence over restoring a previous reading position.
    if (event.target instanceof Element && accepts(event.target as HTMLElement)) settle();
  }
  root.addEventListener('scroll', scrolled, true);
  for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown']) root.addEventListener(name, userNavigation, true);
  window.addEventListener('pagehide', save);
  if (restoring) {
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'hidden'] });
    restore();
  }
  return () => {
    settle(); cancelAnimationFrame(saveFrame); save();
    root.removeEventListener('scroll', scrolled, true);
    for (const name of ['wheel', 'touchstart', 'pointerdown', 'keydown']) root.removeEventListener(name, userNavigation, true);
    window.removeEventListener('pagehide', save);
  };
}
