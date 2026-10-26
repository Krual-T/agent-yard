import type { HostMessage, ObjectValue } from './protocol.ts';
import { record } from './protocol.ts';

export interface PetPosition { x: number; y: number }
export interface WebPetState {
  isOpen: boolean;
  selectedAvatarId: string;
  size: number;
  petVisible: boolean;
  visibility: 'always-visible' | 'on-demand';
  position: PetPosition | null;
}

const openKey = 'electron-avatar-overlay-open';
const positionKey = 'web-pet-position';
const settingKeys = new Set(['selected-avatar-id', 'avatar-overlay-mascot-width-px', 'avatar-overlay-pet-visible', 'pet-visibility']);

export function petPosition(value: unknown): PetPosition | null {
  const { x, y } = record(value);
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 1 &&
    typeof y === 'number' && Number.isFinite(y) && y >= 0 && y <= 1 ? { x, y } : null;
}

// Desktop Mini uses a separate BrowserWindow. The Web host keeps its toggle
// and settings contract, and publishes state for a small in-page React surface.
export function createPetOverlay(globals: ObjectValue, settings: ObjectValue,
  persist: () => Promise<unknown>, broadcast: (message: HostMessage) => void) {
  function snapshot(): WebPetState {
    const width = settings['avatar-overlay-mascot-width-px'];
    return {
      isOpen: globals[openKey] === true,
      selectedAvatarId: typeof settings['selected-avatar-id'] === 'string' ? settings['selected-avatar-id'] : 'codex',
      size: typeof width === 'number' && Number.isFinite(width) ? Math.max(80, Math.min(224, width)) : 112,
      petVisible: settings['avatar-overlay-pet-visible'] !== false,
      visibility: settings['pet-visibility'] === 'on-demand' ? 'on-demand' : 'always-visible',
      position: petPosition(globals[positionKey]),
    };
  }
  function publish(send = broadcast) {
    const state = snapshot();
    send({ type: 'avatar-overlay-open-state-changed', isOpen: state.isOpen });
    send({ type: 'workbench-pet-state', state });
  }
  async function handle(message: HostMessage, reply: (message: HostMessage) => void): Promise<boolean> {
    if (message.type === 'avatar-overlay-open-state-request' || message.type === 'electron-avatar-overlay-restore-ready') {
      publish(reply);
      return true;
    }
    let key: string, value: unknown;
    if (message.type === 'avatar-overlay-open') {
      key = openKey; value = globals[openKey] !== true;
    } else if (message.type === 'avatar-overlay-close' || message.type === 'avatar-overlay-hide') {
      key = openKey; value = false;
    } else if (message.type === 'workbench-pet-position') {
      const position = petPosition(message.position);
      if (position === null) return true;
      key = positionKey; value = position;
    } else return false;
    const previous = globals[key];
    globals[key] = value;
    try { await persist(); }
    catch {
      globals[key] = previous;
      publish();
      reply({ type: 'workbench-pet-error', error: '宠物设置保存失败，请重试。' });
      return true;
    }
    publish();
    return true;
  }
  return { handle, publish, snapshot, settingChanged: (key: string) => { if (settingKeys.has(key)) publish(); } };
}
