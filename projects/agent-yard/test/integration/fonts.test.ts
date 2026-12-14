import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fontLibrary } from '../../packages/host-server/src/features/fonts.ts';

test('uploaded faces survive a fresh library and can be removed', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'yard-fonts-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const start = async () => {
    const fonts = fontLibrary(join(dir, 'empty'), join(dir, 'uploads'));
    const server = createServer((req, res) => void fonts(req, res, req.url!));
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => { server.close(); });
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    return 'http://127.0.0.1:' + address.port + '/api/fonts';
  };
  const bytes = await readFile('public/fonts/inter/files/inter-latin-400-normal.woff2');
  const upload = await fetch(await start(), { method: 'POST', body: bytes });
  assert.equal(upload.status, 200);
  const url = await start();
  const [face] = await (await fetch(url)).json() as { id: string; builtin: boolean }[];
  assert.equal(face.builtin, false);
  const resource = url + '/' + face.id;
  assert.deepEqual(Buffer.from(await (await fetch(resource)).arrayBuffer()), bytes);
  assert.equal((await fetch(resource, { method: 'DELETE' })).status, 200);
  assert.deepEqual(await (await fetch(await start())).json(), []);
});
