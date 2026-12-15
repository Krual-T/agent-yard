import { Agent, EnvHttpProxyAgent } from 'undici';
import { join } from 'node:path';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';

const defaults = { feishu: false, codeup: false, push: true };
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
  let system: EnvHttpProxyAgent | undefined;
  function route(service: keyof typeof defaults | 'updates' | 'usage'): typeof fetch {
    return (url, init) => {
      const useSystem = service === 'updates' || service === 'usage' || settings[service];
      const dispatcher = useSystem ? (system ??= new EnvHttpProxyAgent()) : direct;
      const options = { ...init, dispatcher };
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
    close: () => Promise.all([direct.destroy(), system?.destroy()]),
  };
}
