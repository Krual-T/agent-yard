import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

export const upstream = 'https://github.com/Krual-T/agent-yard/releases';
export const github = upstream + '/latest/download';
const root = join(process.env.XDG_DATA_HOME || join(homedir(), '.local/share'),'agent-yard');
const preference = join(root,'feed');

export function source() {
  return process.env.YARD_FEED || (existsSync(preference) ? readFileSync(preference,'utf8').trim() : '') || github;
}

export async function download(feed:string, name:string, version?:string) {
  if (!feed.startsWith('https://')) return readFileSync(join(resolve(feed),name));
  const base = feed === github && version ? upstream + '/download/v' + version : feed;
  let url = new URL(name, base.replace(/\/?$/,'/'));
  const signal = AbortSignal.timeout(version ? 30 * 60 * 1000 : 10000);
  for (let i=0; i<5; i++) {
    const response = await fetch(url,{redirect:'manual', signal});
    if (response.ok) return Buffer.from(await response.arrayBuffer());
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location || response.status < 300 || response.status >= 400) throw Error('Update server HTTP '+response.status);
    url = new URL(location,url);
    if (url.protocol !== 'https:' || (feed === github && !['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(url.hostname)))
      throw Error('Unexpected release redirect');
  }
  throw Error('Too many release redirects');
}

export async function manifest(feed=source()) {
  const value = JSON.parse((await download(feed,'latest.json')).toString());
  if (typeof value.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(value.version) ||
      value.platform !== process.platform || value.arch !== process.arch ||
      value.file !== 'yard-'+value.version+'-'+process.platform+'-'+process.arch+'.tar.gz' ||
      !/^[0-9a-f]{40,64}$/.test(value.commit) || !/^[0-9a-f]{64}$/.test(value.sha256) ||
      !/^v\d+\.\d+\.\d+$/.test(value.node)) throw Error('Invalid release or incompatible platform');
  return value;
}

type Result = { latest?:string; notes?:string; offline?:boolean; url?:string };
let cache: { feed:string; expires:number; result:Promise<Result> } | undefined;
export function checkUpdates(refresh=false) {
  const feed = source();
  if (cache?.feed === feed && cache.expires > Date.now() && !refresh) return cache.result;
  const result = manifest(feed).then(({version,notes})=>({
    latest:version, notes:typeof notes==='string' ? notes : '', url:feed===github ? upstream+'/tag/v'+version : undefined
  })).catch(() => {
    try {
      const saved = JSON.parse(readFileSync(join(root,'checked.json'),'utf8'));
      if (saved.feed===feed) return {latest:saved.version,offline:true};
    } catch { /* No previous successful check. */ }
    return {offline:true};
  });
  cache = {feed,expires:Date.now()+15*60*1000,result};
  return result;
}
