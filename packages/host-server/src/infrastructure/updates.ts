import { execFile } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import { existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync, renameSync, rmSync } from 'node:fs';
import { homedir, release } from 'node:os';
import { join, resolve } from 'node:path';

export const upstream = 'https://github.com/Krual-T/agent-yard/releases';
export const github = upstream + '/latest/download';
const root = join(process.env.XDG_DATA_HOME || join(homedir(), '.local/share'),'agent-yard');
const preference = join(root,'feed');
export const releasesDir = join(root, 'releases');

/** A downloaded archive and a local `service.ts prepare` build share this directory. */
export function findRelease(release: { version: string; commit?: string }) {
  if (!existsSync(releasesDir)) return undefined;
  for (const entry of readdirSync(releasesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const dir = join(releasesDir, entry.name);
    try {
      if (!existsSync(join(dir, '.local/source-workspace.js'))) continue;
      const manifest = JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'));
      // A local --head build records the commit but a development version string.
      if (release.commit) {
        if (manifest.commit === release.commit) return dir;
        continue;
      }
      const versionFile = join(dir, '.local/version.json');
      const version = existsSync(versionFile) ? JSON.parse(readFileSync(versionFile, 'utf8')).version : manifest.version;
      if (version === release.version || manifest.version === release.version || manifest.tag === 'v' + release.version) return dir;
    } catch { /* Skip incomplete or unrelated release directories. */ }
  }
  return undefined;
}

export function source() {
  return process.env.YARD_FEED || (existsSync(preference) ? readFileSync(preference,'utf8').trim() : '') || github;
}

type ProxySetting = {mode:'system'|'direct'} | {mode:'manual'; location:'local'|'windows'; address:string};
const proxyFile = join(root,'update-proxy.json');
export const windowsHost = /microsoft/i.test(release());

export function parseProxy(value:unknown):ProxySetting {
  if (value && typeof value === 'object' && 'mode' in value) {
    const {mode} = value;
    if (mode === 'system' || mode === 'direct') return {mode};
    if (mode === 'manual' && 'location' in value && 'address' in value && typeof value.address === 'string') {
      const {location} = value;
      if (location === 'windows' && !windowsHost) throw Error('Windows host requires WSL.');
      const address = value.address.trim();
      if ((location === 'local' || location === 'windows') &&
          /^https?:\/\/(?:[a-z0-9._-]+|\[[a-f\d:]+\]):[0-9]{1,5}\/?$/i.test(address) && URL.canParse(address)) {
        const url = new URL(address);
        if (url.port !== '0') return {mode,location,address:address.replace(/\/$/,'')};
      }
    }
  }
  throw Error('Enter an HTTP or HTTPS proxy URL with a port and no credentials.');
}

export function readProxy():ProxySetting {
  return existsSync(proxyFile) ? parseProxy(JSON.parse(readFileSync(proxyFile,'utf8'))) : {mode:'system'};
}

export function saveProxy(setting:ProxySetting) {
  mkdirSync(root,{recursive:true,mode:0o700});
  const tmp = proxyFile + '.' + randomUUID();
  try {
    writeFileSync(tmp,JSON.stringify(setting),{mode:0o600});
    renameSync(tmp,proxyFile);
    cache = undefined;
  } finally { rmSync(tmp,{force:true}); }
}

async function requestUpdate(url:URL, proxy:ProxySetting, signal:AbortSignal, bundle:boolean, systemFetch:typeof fetch) {
  if (proxy.mode === 'system') {
    const response = await systemFetch(url,{redirect:'manual',signal});
    const data = response.ok ? Buffer.from(await response.arrayBuffer()) : undefined;
    if (!response.ok) await response.body?.cancel();
    return {status:response.status,location:response.headers.get('location'),data};
  }
  // Keep redirects in the shared allowlist loop. Binary stdout must contain only the package.
  const windows = proxy.mode === 'manual' && proxy.location === 'windows';
  const command = windows ? 'curl.exe' : 'curl';
  const args = proxy.mode === 'manual' ? ['--proxy',proxy.address,'--noproxy',''] : ['--noproxy','*'];
  try {
    const {stdout,stderr} = await promisify(execFile)(command,[
      '-q','--silent','--globoff','--proto','=https',...args,
      '--write-out','%{stderr}YARD:%{http_code}:%{redirect_url}',url.href
    ],{signal,encoding:'buffer',windowsHide:true,maxBuffer:bundle ? 512*1024*1024 : 1024*1024});
    const match = /YARD:(\d{3}):(.*)$/.exec(stderr.toString().trim());
    if (!match) throw Error();
    const status = Number(match[1]);
    return {status,location:match[2],data:status === 200 ? stdout : undefined};
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String((error as {code?:unknown}).code) : '';
    throw Error('Cannot reach the update server. Check ' + command + ' and the proxy settings.' + (code ? ' (' + code + ')' : ''));
  }
}

export async function download(feed:string, name:string, version?:string, setting?:ProxySetting, systemFetch:typeof fetch=fetch) {
  if (!feed.startsWith('https://')) return readFileSync(join(resolve(feed),name));
  const proxy = setting ?? readProxy();
  const base = feed === github && version ? upstream + '/download/v' + version : feed;
  let url = new URL(name, base.replace(/\/?$/,'/'));
  // A proxied manifest check crosses up to three GitHub hosts; keep the budget per hop.
  const timeout = version ? 30 * 60 * 1000 : 30 * 1000;
  for (let i=0; i<5; i++) {
    const signal = AbortSignal.timeout(timeout);
    const {status,location,data} = await requestUpdate(url,proxy,signal,!!version,systemFetch);
    if (data) return data;
    if (!location || status < 300 || status >= 400) throw Error('Update server HTTP '+status);
    url = new URL(location,url);
    if (url.protocol !== 'https:' || (feed === github && !['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(url.hostname)))
      throw Error('Unexpected release redirect');
  }
  throw Error('Too many release redirects');
}

export async function downloadToFile(feed:string, name:string, target:string, version?:string,
  setting?:ProxySetting, onProgress?:(received:number,total?:number)=>void, systemFetch:typeof fetch=fetch) {
  const proxy = setting ?? readProxy();
  if (!feed.startsWith('https://') || proxy.mode !== 'system') {
    const data = await download(feed,name,version,proxy,systemFetch);
    await new Promise<void>((resolve,reject) => { const stream = createWriteStream(target); stream.on('error',reject).on('finish',resolve).end(data); });
    onProgress?.(data.byteLength, data.byteLength);
    return;
  }
  const base = feed === github && version ? upstream + '/download/v' + version : feed;
  let url = new URL(name, base.replace(/\/?$/,'/'));
  const timeout = version ? 30 * 60 * 1000 : 30 * 1000;
  for (let i=0; i<5; i++) {
    const response = await systemFetch(url,{redirect:'manual',signal:AbortSignal.timeout(timeout)});
    if (response.ok && response.body) {
      const total = Number(response.headers.get('content-length')) || undefined;
      let received = 0;
      const output = createWriteStream(target);
      try {
        const reader = response.body.getReader();
        for (;;) {
          const next = await reader.read();
          if (next.done) break;
          const chunk = next.value;
          received += chunk.byteLength;
          if (!output.write(chunk)) await new Promise<void>(resolve => output.once('drain',resolve));
          onProgress?.(received,total);
        }
        await new Promise<void>((resolve,reject) => output.end((error?: Error) => error ? reject(error) : resolve()));
      } catch (error) { output.destroy(); throw error; }
      return;
    }
    const location = response.headers.get('location');
    if (!location || response.status < 300 || response.status >= 400) throw Error('Update server HTTP '+response.status);
    url = new URL(location,url);
    if (url.protocol !== 'https:' || (feed === github && !['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(url.hostname))) throw Error('Unexpected release redirect');
  }
  throw Error('Too many release redirects');
}

export async function manifest(feed=source(), setting?:ProxySetting, systemFetch:typeof fetch=fetch) {
  const value = JSON.parse((await download(feed,'latest.json',undefined,setting,systemFetch)).toString());
  if (typeof value.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(value.version) ||
      value.platform !== process.platform || value.arch !== process.arch ||
      value.file !== 'yard-'+value.version+'-'+process.platform+'-'+process.arch+'.tar.gz' ||
      !/^[0-9a-f]{40,64}$/.test(value.commit) || !/^[0-9a-f]{64}$/.test(value.sha256) ||
      !/^v\d+\.\d+\.\d+$/.test(value.node)) throw Error('Invalid release or incompatible platform');
  return value;
}

type Result = { latest?:string; notes?:string; commit?:string; node?:string; offline?:boolean; url?:string };
let cache: { feed:string; expires:number; result:Promise<Result> } | undefined;
export function checkUpdates(refresh=false, systemFetch:typeof fetch=fetch) {
  const feed = source();
  if (cache?.feed === feed && cache.expires > Date.now() && !refresh) return cache.result;
  const result = manifest(feed,undefined,systemFetch).then(({version,notes,commit,node})=>({
    latest:version, notes:typeof notes==='string' ? notes : '', commit, node,
    url:feed===github ? upstream+'/tag/v'+version : undefined
  })).catch(() => {
    try {
      const saved = JSON.parse(readFileSync(join(root,'checked.json'),'utf8'));
      if (saved.feed===feed) return {latest:saved.version, notes:typeof saved.notes==='string' ? saved.notes : '',
        commit:typeof saved.commit==='string' ? saved.commit : undefined, node:typeof saved.node==='string' ? saved.node : undefined, offline:true};
    } catch { /* No previous successful check. */ }
    return {offline:true};
  });
  cache = {feed,expires:Date.now()+15*60*1000,result};
  // Retry a failed check soon instead of hiding an available release for the full cache window.
  void result.then(value => { if ('offline' in value && value.offline && cache?.result === result) cache.expires = Date.now()+60*1000; });
  return result;
}
