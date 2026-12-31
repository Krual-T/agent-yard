import type { TestContext } from 'node:test';
import type { Server } from 'node:http';

// node:test runs after hooks FIFO. Share one LIFO stack across nested fixtures.
const stacks = new WeakMap<TestContext, AsyncDisposableStack>();
export function defer(t: TestContext, cleanup: () => void | PromiseLike<void>) {
  let stack = stacks.get(t);
  if (!stack) {
    const resources = new AsyncDisposableStack();
    stacks.set(t, resources);
    t.after(() => resources.disposeAsync());
    stack = resources;
  }
  stack.defer(cleanup);
}

export async function closeHttp(server: Server) {
  server.closeIdleConnections();
  server.closeAllConnections();
  await new Promise<void>(done => server.close(() => done()));
}
