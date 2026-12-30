import { randomBytes } from 'node:crypto';

export const YARD_BOOT_ID_HEADER = 'X-Yard-Boot-ID';

export const bootId = randomBytes(8).toString('hex');

export function currentBootId(): string {
  return bootId;
}
