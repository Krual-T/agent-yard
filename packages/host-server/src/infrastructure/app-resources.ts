import { fileURLToPath } from 'node:url';
import { basename, dirname, join, resolve } from 'node:path';

const here = fileURLToPath(import.meta.url);
const hereDir = dirname(here);

export const projectRoot = process.env.YARD_PROJECT_ROOT
  ? resolve(process.env.YARD_PROJECT_ROOT)
  : basename(hereDir) === '.local'
    ? dirname(hereDir)
    : fileURLToPath(new URL('../../../..', import.meta.url));

export const nativeToolsVersion = '26.1013.40934';
export const bundledAppToolsAdapter = join(
  projectRoot,
  `runtimes/app-tools/${nativeToolsVersion}/server.mjs`,
);
