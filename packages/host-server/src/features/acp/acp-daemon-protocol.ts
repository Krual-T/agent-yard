import { createHash } from 'node:crypto';
import { createServer, type Server, type Socket } from 'node:net';
import { realpathSync } from 'node:fs';
export const MAX_FRAME_BYTES = 32 * 1024 * 1024;
export function listen(server: Server, path: string) {
  return new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(path, () => {
      server.off('error', reject);
      resolve();
    });
  });
}
export async function lockInstance(dataDir: string) {
  const server = createServer((socket) => socket.destroy());
  await listen(server, '\0yard-acp-' + createHash('sha256').update(realpathSync(dataDir)).digest('hex'));
  return server;
}
export type Frame = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { code: number; message: string };
};
export function write(socket: Socket, frame: Frame) {
  if (!socket.writable) return;
  const data = JSON.stringify({ jsonrpc: '2.0', ...frame });
  if (Buffer.byteLength(data) > MAX_FRAME_BYTES || socket.writableLength > MAX_FRAME_BYTES * 2) {
    socket.destroy();
    return;
  }
  socket.write(data + '\n');
}
export function readFrames(socket: Socket, handle: (frame: Frame) => void, invalid: () => void) {
  let parts: Buffer[] = [];
  let size = 0;
  socket.on('data', (chunk: Buffer) => {
    let start = 0;
    while (start < chunk.length) {
      const end = chunk.indexOf(10, start);
      const part = chunk.subarray(start, end < 0 ? chunk.length : end);
      size += part.length;
      if (size > MAX_FRAME_BYTES) {
        socket.pause();
        invalid();
        return;
      }
      parts.push(part);
      if (end < 0) return;
      try {
        const frame = JSON.parse(Buffer.concat(parts, size).toString('utf8'));
        if (frame?.jsonrpc !== '2.0') throw Error('Invalid RPC');
        handle(frame);
      } catch {
        socket.pause();
        invalid();
        return;
      }
      parts = [];
      size = 0;
      start = end + 1;
    }
  });
}
