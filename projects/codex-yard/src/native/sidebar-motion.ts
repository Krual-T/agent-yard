/** Commit the sidebar's final layout once, then move its retained surface and
 * the workspace with compositor animations. Text is never scaled. */
export function installSidebarMotion() {
  const active = new Set<Animation>();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const cancel = () => { for (const animation of active) animation.cancel(); active.clear(); };
  const animate = (element: HTMLElement, frames: Keyframe[], duration: number) => {
    const animation = element.animate(frames, { duration, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', fill: 'both' });
    animation.id = 'yard-sidebar-transition';
    active.add(animation);
    void animation.finished.then(() => { active.delete(animation); animation.cancel(); }, () => { active.delete(animation); });
  };
  const transition = (open: boolean, commit: () => void, reduce: boolean): boolean => {
    const slot = document.querySelector<HTMLElement>('[data-yard-sidebar-slot]');
    const panel = slot?.querySelector<HTMLElement>('.app-shell-left-panel');
    const row = slot?.closest('[data-app-shell-workspace-row]');
    // The surface also contains fixed window controls. Transform only its
    // content viewport, so those controls keep their viewport coordinates.
    const workspace = row?.querySelector<HTMLElement>('[data-app-shell-main-content-layout]');
    if (!slot || !panel || !workspace || typeof panel.animate !== 'function') return false;
    if (!active.size && panel.inert === !open) { commit(); return true; }
    // Read the current visual positions before canceling an interrupted
    // transition. A reversal starts exactly where the previous one reached.
    // Centered chat content moves by half the sidebar width. Track a content
    // anchor so committing the narrower viewport does not jump its text.
    const anchor = workspace.querySelector<HTMLElement>('[contenteditable="true"][role="textbox"]')
      ?? workspace.querySelector<HTMLElement>('h1, h2, p') ?? workspace;
    const panelBefore = panel.getBoundingClientRect(), anchorBefore = anchor.getBoundingClientRect();
    const tabs = row?.querySelector<HTMLElement>('div[data-app-shell-tab-row]');
    const tabsBefore = tabs?.getBoundingClientRect();
    const opacity = getComputedStyle(panel).opacity;
    cancel();
    commit();
    if (!panel.isConnected || !workspace.isConnected) return true;
    // The pinned motion renderer normally writes this value on its next frame.
    // Apply the same final width now so FLIP measures the committed layout.
    slot.style.width = `${open ? panel.offsetWidth : 0}px`;
    if (reduce || reducedMotion.matches) return true;
    const slotAfter = slot.getBoundingClientRect(), panelAfter = panel.getBoundingClientRect();
    const workspaceAfter = workspace.getBoundingClientRect();
    const panelScale = panelAfter.width / panel.offsetWidth || 1;
    const workspaceScale = workspaceAfter.width / workspace.offsetWidth || 1;
    const duration = open ? 240 : 200;
    animate(panel, [
      { transform: `translateX(${(panelBefore.left - slotAfter.left) / panelScale}px)`, opacity },
      { transform: open ? 'translateX(0)' : 'translateX(-100%)', opacity: open ? 1 : 0 },
    ], duration);
    const anchorAfter = anchor.isConnected ? anchor.getBoundingClientRect() : workspaceAfter;
    const offset = (anchorBefore.left - anchorAfter.left) / workspaceScale;
    if (Math.abs(offset) > 0.5) animate(workspace, [{ transform: `translateX(${offset}px)` }, { transform: 'translateX(0)' }], duration);
    if (tabs?.isConnected && tabsBefore) {
      const after = tabs.getBoundingClientRect();
      const scale = after.width / tabs.offsetWidth || 1, delta = (tabsBefore.left - after.left) / scale;
      if (Math.abs(delta) > 0.5) animate(tabs, [{ transform: `translateX(${delta}px)` }, { transform: 'translateX(0)' }], duration);
    }
    return true;
  };
  Object.assign(window, { workbenchAnimateSidebar: transition });
  window.addEventListener('resize', cancel);
  reducedMotion.addEventListener('change', cancel);
  window.addEventListener('pagehide', cancel);
}
