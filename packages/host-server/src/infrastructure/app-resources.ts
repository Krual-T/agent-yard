import { fileURLToPath } from 'node:url';

export const projectRoot = fileURLToPath(new URL('../../../..', import.meta.url));
export const nativeToolsVersion = '26.1013.40934';
export const bundledAppToolsAdapter = fileURLToPath(new URL(`../../../../runtimes/app-tools/${nativeToolsVersion}/server.mjs`, import.meta.url));
