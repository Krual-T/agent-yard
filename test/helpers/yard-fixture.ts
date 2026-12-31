import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The fake daemon never launches an MCP adapter. Supply a readable fixture
// path for the host's configuration checks, without installing Codex Desktop.
export const fixtureAdapterPath = fileURLToPath(import.meta.url);

export async function yardFixture(root: string) {
  const renderer = join(root, 'renderer');
  await mkdir(renderer);
  await writeFile(join(renderer, 'renderer.json'), '{}');
  return { renderer, adapterPath: fixtureAdapterPath, acpSocketPath: '' };
}
