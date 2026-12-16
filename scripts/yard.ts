import { source, manifest, downloadToFile } from '../packages/host-server/src/infrastructure/updates.ts';
import { readyForService } from './wsl-service.ts';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, cpSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { stable } from './release.ts';

const home = process.env.XDG_DATA_HOME || join(homedir(),'.local/share');
const root = join(home,'agent-yard');
const here = dirname(fileURLToPath(import.meta.url));
const config = join(root,'config');
const feed = source();
const read = (p:string) => existsSync(p) ? readFileSync(p,'utf8').trim() : '';
export function compare(a:string,b:string) {
  if (!stable.test(a) || !stable.test(b)) throw Error('Invalid version');
  const right = b.split('.').map(Number);
  return a.split('.').map((part,i)=>Number(part)-right[i]).find(Boolean) || 0;
}
function setup() {
  const bin = join(homedir(),'.local/bin/yard');
  const destination = join(root,'cli');
  if (existsSync(bin) && !read(bin).startsWith('#!/bin/sh\n# Agent Yard CLI\n')) throw Error('Existing yard command retained');
  mkdirSync(dirname(bin),{recursive:true});
  mkdirSync(destination,{recursive:true});
  const updates = '../packages/host-server/src/infrastructure/updates.ts';
  cpSync(join(here,updates),join(destination,updates));
  for (const file of ['yard.ts','release.ts','service.ts','wsl-service.ts'])
    cpSync(join(here,file),join(destination,file));
  writeFileSync(join(root,'package.json'),'{"type":"module","private":true}');
  const entry = join(destination,'yard.ts').replaceAll("'","'\\''");
  writeFileSync(bin,"#!/bin/sh\n# Agent Yard CLI\nexec node --use-env-proxy '"+entry+"' \"$@\"\n",{mode:0o755});
  if (process.env.YARD_FEED) writeFileSync(join(root,'feed'),feed.startsWith('https://')?feed:resolve(feed));
  console.log('Installed',bin);
}
async function main() {
  const [command='status',...args] = process.argv.slice(2);
  if (command === 'setup') return setup();
  if (!readyForService(command, 'yard install')) return;
  const dry = args.includes('--dry-run');
  const cwd = read(join(root,'config-source')) || config;
  if (!['status','check','doctor','versions','logs','install','start','stop','restart','update','uninstall','rollback','prune'].includes(command))
    throw Error('Expected yard status, check, install, update, rollback, start, stop, restart, logs, doctor or uninstall');
  const current = join(root,'current');
  const version = JSON.parse(read(join(current,'.local/version.json')) || '{}').version;
  const env:NodeJS.ProcessEnv = {...process.env,YARD_CLIENT:'1'};
  if (['status','doctor','check','update','install','versions'].includes(command)) {
    try {
      const latest = await manifest(feed);
      const delta = version && stable.test(version) ? compare(latest.version,version) : 1;
      console.log({installed:version,latest:latest.version,updateAvailable:delta>0,notes:latest.notes});
      if (!dry) {
        mkdirSync(root,{recursive:true,mode:0o700});
        writeFileSync(join(root,'checked.json'),JSON.stringify({feed,version:latest.version,notes:latest.notes}));
      }
      if (command==='check') return;
      if ((command==='update' || command==='install') && !(command==='install' && version)) {
        if (delta<0) throw Error('Use rollback to downgrade');
        if (dry) return;
        if (!process.env.YARD_CLIENT_LOCK) {
          mkdirSync(root,{recursive:true,mode:0o700});
          execFileSync('flock',[join(root,'client.lock'),process.execPath,'--use-env-proxy',...process.argv.slice(1)],{stdio:'inherit',env:{...process.env,YARD_CLIENT_LOCK:'1'}});
          return;
        }
        const parent = join(root,'releases');
        mkdirSync(parent,{recursive:true});
        const target = join(parent,'v'+latest.version+'-'+latest.node);
        if (!/^v\d+\.\d+\.\d+$/.test(latest.node)) throw Error('Invalid Node version');
        if (!existsSync(target)) {
          const stage = mkdtempSync(join(root,'.download-'));
          try {
            const archive = join(stage,'package.tgz');
            const progress = (received:number,total?:number) => {
              if (process.env.YARD_UPDATE_PROGRESS_FILE) writeFileSync(process.env.YARD_UPDATE_PROGRESS_FILE,JSON.stringify({received,total,version:latest.version}));
            };
            await downloadToFile(feed,latest.file,archive,latest.version,undefined,progress);
            const hash = createHash('sha256');
            const bytes = readFileSync(archive);
            if (hash.update(bytes).digest('hex')!==latest.sha256) throw Error('Checksum mismatch');
            execFileSync('tar',['-xzf','package.tgz'],{cwd:stage});
            const bundled = JSON.parse(read(join(stage,'yard/manifest.json')));
            if (bundled.commit!==latest.commit || bundled.version!==latest.version) throw Error('Manifest mismatch');
            renameSync(join(stage,'yard'),target);
          } finally { rmSync(stage,{recursive:true,force:true}); }
        }
        if (JSON.parse(read(join(target,'manifest.json'))).commit!==latest.commit) throw Error('Changed release');
        env.YARD_BUNDLE = target;
      }
    } catch(error) {
      if (!['status','doctor','versions'].includes(command) && !(command==='install' && version)) throw error;
      console.warn('Update source unavailable:',String(error));
    }
  }
  if (!dry) mkdirSync(cwd,{recursive:true});
  execFileSync(process.execPath,[join(here,'service.ts'),command,...args],{cwd:existsSync(cwd)?cwd:here,env,stdio:'inherit'});
}
if (import.meta.main) await main();
