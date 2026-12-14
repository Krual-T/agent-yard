import { Agent } from 'undici';
import { join } from 'node:path';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const defaults = { feishu: false, codeup: false, push: false };
function parse(value: unknown) {
  if (!value || typeof value !== 'object' ||
      Object.keys(defaults).some(key => typeof Reflect.get(value, key) !== 'boolean')) throw Error('Invalid network settings');
  const { feishu, codeup, push } = value as typeof defaults;
  return { feishu, codeup, push };
}

export function createNetwork(dataDir: string) {
  const path = join(dataDir, 'service-network.json');
  let settings = existsSync(path) ? parse(JSON.parse(readFileSync(path, 'utf8'))) : defaults;
  const direct = new Agent();
  function route(service: keyof typeof defaults): typeof fetch {
    return (url, init) => {
      if (settings[service]) return fetch(url, init);
      const options = { ...init, dispatcher: direct };
      // Node 24 ships the v7 dispatcher ABI. @types/node 26 models v8.
      return fetch(url, options as RequestInit);
    };
  }
  return {
    route, read: () => settings,
    save(value: unknown) {
      const next = parse(value);
      writeFileSync(path + '.tmp', JSON.stringify(next), { mode: 0o600 });
      renameSync(path + '.tmp', path);
      settings = next;
    },
    close: () => direct.destroy(),
  };
}
