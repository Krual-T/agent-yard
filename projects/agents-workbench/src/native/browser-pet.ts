import type { ComponentType, PointerEvent as ReactPointerEvent } from 'react';
import type { Root } from 'react-dom/client';
import type { HostMessage } from './protocol.ts';
import type { PetPosition, WebPetState } from './pet-overlay.ts';
import type { CustomPetAvatar } from './pet-assets.ts';

type ReactRuntime = typeof import('react');
interface AvatarSource { assetRef?: string; petId?: string; spritesheetUrl?: string; spriteRowCount?: number }
interface Avatar { id: string; assetRef: string; displayName: string }
interface SpriteProps {
  assetMap: Record<string, string>;
  source: AvatarSource;
  state: string;
  size: 'container';
  respondToHover: boolean;
}
export interface PetRenderer {
  i9: ComponentType<SpriteProps>;
  t9(): void;
  e9(): void;
  R7(): void;
  $7: Record<string, string>;
  K7: Avatar[];
}

// The shipped sidebar uses layers 40/42; menus and dialogs use 50.
const styles = `
[data-workbench-pet] { position:fixed; z-index:45; pointer-events:none; display:flex; flex-direction:column; align-items:center; max-width:calc(100vw - 24px); color:var(--color-text-primary, #333); }
[data-workbench-pet] button, [data-workbench-pet] a { pointer-events:auto; }
[data-workbench-pet] button { font:inherit; color:inherit; cursor:pointer; }
[data-workbench-pet] button:focus-visible, [data-workbench-pet] a:focus-visible { outline:2px solid var(--color-text-info, #3878df); outline-offset:2px; }
[data-workbench-pet] .web-pet-controls { display:flex; gap:4px; padding:4px; border:1px solid var(--color-border-subtle, #ddd); border-radius:12px; background:var(--color-bg-primary, #fff); box-shadow:0 2px 8px #0001; pointer-events:auto; }
[data-workbench-pet] .web-pet-controls button, [data-workbench-pet] a { display:flex; align-items:center; justify-content:center; width:30px; height:28px; border:0; border-radius:8px; background:transparent; text-decoration:none; color:inherit; }
[data-workbench-pet] .web-pet-controls button:hover, [data-workbench-pet] a:hover { background:var(--color-bg-secondary, #8882); }
[data-workbench-pet] .web-pet-drag { touch-action:none; cursor:grab; }
[data-workbench-pet] .web-pet-sprite { border:0; padding:0; background:transparent; touch-action:manipulation; }
[data-workbench-pet] .web-pet-drag:active { cursor:grabbing; }
`;

// Use the shipped runtime and sprite component; bundling a second React copy
// would give the compiled component a different hook dispatcher.
export function mountBrowserPet(react: ReactRuntime, dom: { createRoot(element: Element): Root },
  renderer: PetRenderer, send: (message: HostMessage) => Promise<void>) {
  renderer.t9();
  renderer.e9();
  renderer.R7();
  const h = react.createElement;
  const container = document.createElement('div');
  container.id = 'workbench-pet-root';
  document.body.append(container);
  const style = document.createElement('style');
  style.textContent = styles;
  document.head.append(style);

  function Pet() {
    const [state, setState] = react.useState<WebPetState | null>(null);
    const [position, setPosition] = react.useState<PetPosition | null>(null);
    const [viewport, setViewport] = react.useState({ width: window.innerWidth, height: window.innerHeight });
    const [animation, setAnimation] = react.useState('idle');
    const [hovered, setHovered] = react.useState(false);
    const [custom, setCustom] = react.useState<CustomPetAvatar | null>(null);
    const [error, setError] = react.useState('');
    const timer = react.useRef<ReturnType<typeof setTimeout> | null>(null);
    const drag = react.useRef<{ pointerId: number; x: number; y: number; left: number; top: number; position: PetPosition | null } | null>(null);
    react.useEffect(() => {
      const listener = (event: MessageEvent<HostMessage>) => {
        if (event.source !== window || event.origin !== location.origin) return;
        if (event.data.type === 'workbench-pet-state') {
          const next = event.data.state as WebPetState;
          setState(next); setPosition(next.position); setError('');
        }
        if (event.data.type === 'workbench-pet-error') setError(String(event.data.error));
        if (event.data.type === 'codex-app-server-connection-changed' && event.data.hostId === 'local' && event.data.state === 'connected') {
          void send({ type: 'avatar-overlay-open-state-request' });
        }
      };
      const resize = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
      window.addEventListener('message', listener);
      window.addEventListener('resize', resize);
      void send({ type: 'avatar-overlay-open-state-request' });
      return () => {
        window.removeEventListener('message', listener);
        window.removeEventListener('resize', resize);
        if (timer.current !== null) clearTimeout(timer.current);
      };
    }, []);
    react.useEffect(() => {
      setCustom(null);
      const id = state?.selectedAvatarId;
      if (!state?.isOpen || !id?.startsWith('custom:')) return;
      const requestId = crypto.randomUUID();
      const listener = (event: MessageEvent<HostMessage>) => {
        if (event.source !== window || event.origin !== location.origin || event.data.type !== 'fetch-response' || event.data.requestId !== requestId) return;
        window.removeEventListener('message', listener);
        if (event.data.responseType === 'success') setCustom(event.data.body as CustomPetAvatar | null);
        else setError('无法读取所选宠物，暂时显示 Codex。');
      };
      window.addEventListener('message', listener);
      void send({ type: 'fetch', requestId, url: 'vscode://codex/custom-avatars', body: JSON.stringify({ avatarId: id }) });
      return () => window.removeEventListener('message', listener);
    }, [state?.isOpen, state?.selectedAvatarId]);
    react.useEffect(() => {
      if (!state?.isOpen || state.visibility !== 'on-demand') return;
      const hide = (event: MouseEvent) => {
        if (event.target instanceof Node && !container.contains(event.target)) void send({ type: 'avatar-overlay-hide' });
      };
      document.addEventListener('click', hide);
      return () => document.removeEventListener('click', hide);
    }, [state?.isOpen, state?.visibility]);
    if (!state?.isOpen) return error ? h('div', { role: 'alert', style: { position: 'fixed', right: 16, top: 64, zIndex: 45 } }, error) : null;
    const avatar = renderer.K7.find(avatar => avatar.id === state.selectedAvatarId) ?? renderer.K7[0];
    const name = custom?.displayName ?? avatar.displayName;
    const source: AvatarSource = custom ? { petId: custom.id, spritesheetUrl: custom.spritesheetDataUrl, spriteRowCount: custom.spriteVersionNumber === 2 ? 11 : 9 } : { assetRef: avatar.assetRef };
    const spriteHeight = state.size * 208 / 192;
    const width = Math.max(state.size, 140), height = (state.petVisible ? spriteHeight : 0) + 44;
    const maxX = Math.max(0, viewport.width - width - 24), maxY = Math.max(0, viewport.height - height - 24);
    // The desktop default is inside the sidebar, away from the chat composer.
    const defaultPosition = { x: viewport.width >= 768 ? 0 : 1, y: viewport.width >= 768 ? 0.7 : 0.08 };
    const current = position ?? defaultPosition;
    const left = 12 + current.x * maxX, top = 12 + current.y * maxY;
    const savePosition = () => {
      const end = drag.current;
      drag.current = null;
      if (end?.position) void send({ type: 'workbench-pet-position', position: end.position });
    };
    const startDrag = (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left, top, position: null };
      event.currentTarget.setPointerCapture(event.pointerId);
    };
    const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
      const start = drag.current;
      if (!start || start.pointerId !== event.pointerId) return;
      start.position = { x: maxX ? Math.max(0, Math.min(1, (start.left + event.clientX - start.x - 12) / maxX)) : 0,
        y: maxY ? Math.max(0, Math.min(1, (start.top + event.clientY - start.y - 12) / maxY)) : 0 };
      setPosition(start.position);
    };
    const interact = () => {
      setAnimation('waving');
      if (timer.current !== null) clearTimeout(timer.current);
      timer.current = setTimeout(() => setAnimation('idle'), 1600);
    };
    const keepInputFocus = (event: ReactPointerEvent) => { if (event.pointerType === 'mouse') event.preventDefault(); };
    return h('aside', { 'data-workbench-pet': '', 'aria-label': '页内宠物', style: { left, top, width } },
      state.petVisible && h('button', { type: 'button', className: 'web-pet-sprite', 'aria-label': `抚摸 ${name}`,
        title: '悬停跳跃，点击招手', onPointerEnter: () => setHovered(true), onPointerLeave: () => setHovered(false),
        onPointerDown: keepInputFocus, onClick: interact, style: { width: state.size, height: spriteHeight } },
      h(renderer.i9, { assetMap: renderer.$7, source, state: animation === 'idle' && hovered ? 'jumping' : animation, size: 'container', respondToHover: false })),
      h('div', { className: 'web-pet-controls' },
        h('button', { type: 'button', className: 'web-pet-drag', 'aria-label': '拖动宠物', title: '拖动宠物',
          onPointerDown: startDrag, onPointerMove: move, onPointerUp: savePosition, onPointerCancel: savePosition, onLostPointerCapture: savePosition,
          onKeyDown: (event: import('react').KeyboardEvent) => {
            const steps: Record<string, PetPosition> = { ArrowLeft: { x: -0.03, y: 0 }, ArrowRight: { x: 0.03, y: 0 }, ArrowUp: { x: 0, y: -0.03 }, ArrowDown: { x: 0, y: 0.03 } };
            const step = steps[event.key];
            if (!step) return;
            event.preventDefault();
            const next = { x: Math.max(0, Math.min(1, current.x + step.x)), y: Math.max(0, Math.min(1, current.y + step.y)) };
            setPosition(next); void send({ type: 'workbench-pet-position', position: next });
          } }, '⠿'),
        h('a', { href: '/settings/pets', 'aria-label': '宠物设置', title: '宠物设置' }, '⚙'),
        h('button', { type: 'button', 'aria-label': '关闭宠物', title: '关闭宠物', onPointerDown: keepInputFocus,
          onClick: () => void send({ type: 'avatar-overlay-close' }) }, '×')),
      error && h('span', { role: 'alert' }, error));
  }
  dom.createRoot(container).render(h(Pet));
}
