import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { bump } from '../../scripts/release.ts';
import { wslTask, systemdGuide } from '../../scripts/wsl-service.ts';

test('release levels, invalid messages and WSL policy', () => {
  assert.deepEqual(['docs: notes', 'perf(ui): faster', 'feat: API', 'fix!: incompatible',
    'refactor: split\n\nBREAKING CHANGE: removed'].map(bump), [0, 1, 2, 3, 3]);
  assert.throws(() => bump('update'));
  const script = wslTask('Ubuntu 24.04', 'yard', 'auto');
  assert.ok(script.includes('--distribution "Ubuntu 24.04" --user yard --exec'));
  assert.ok(wslTask('Ubuntu', 'yard', 'managed').includes('--distribution Ubuntu --user yard --exec'));
  for (const expected of ['IgnoreNew', 'flock -n', 'Existing WSL startup', 'AtLogOn', 'Get-ScheduledTask'])
    assert.ok(script.includes(expected));
  assert.throws(() => wslTask("bad'", 'yard', 'auto'));
});

test('scoped release, local tags, deployment reuse and rollback', {timeout: 60000}, t => {
  const root = mkdtempSync(join(tmpdir(), 'yard-release-'));
  t.after(() => rmSync(root, {recursive:true,force:true}));
  const cwd = join(root, 'apps/yard');
  mkdirSync(join(cwd, 'scripts'), {recursive:true});
  const env = {...process.env, HOME: root, XDG_DATA_HOME: join(root,'data'), XDG_CONFIG_HOME: join(root,'config'),
    PATH: root + ':' + process.env.PATH, WSL_DISTRO_NAME:'', npm_config_offline:'true',
    GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:'/dev/null'};
  for (const key of ['GIT_DIR','GIT_WORK_TREE','GIT_INDEX_FILE','GIT_PREFIX','GIT_COMMON_DIR']) Reflect.deleteProperty(env,key);
  for (const key of ['YARD_RELEASING','YARD_FEED','YARD_DIST','YARD_CLIENT_LOCK','YARD_BUNDLE','YARD_DEPLOY_LOCKED']) Reflect.deleteProperty(env,key);
  Object.assign(env,{YARD_FEED:join(root,'data/agent-yard-dist')});
  const updates = 'packages/host-server/src/infrastructure/updates.ts';
  mkdirSync(join(cwd,'packages/host-server/src/infrastructure'),{recursive:true});
  copyFileSync(resolve(updates),join(cwd,updates));
  const run = (cmd:string,...args:string[]) => execFileSync(cmd,args,{cwd,env,encoding:'utf8',stdio:'pipe'});
  const git = (...args:string[]) => run('git',...args).trim();
  const release = (...args:string[]) => run(process.execPath, 'scripts/release.ts', ...args);
  for (const file of ['release.ts','service.ts','wsl-service.ts','install-hook.ts','publish.ts','yard.ts']) copyFileSync(resolve('scripts',file),join(cwd,'scripts',file));
  const write = (file:string, text:string) => writeFileSync(join(cwd,file), text);
  const commit = (subject:string) => { git('add','-A',':/'); git('commit','-qm',subject); };
  git('init','-q','-b','main',root); write('../../.gitignore','.npm/\ndata/\nconfig/\n');
  git('config','user.name','Test'); git('config','user.email','test@example.invalid');
  write('package.json', JSON.stringify({name:'agent-yard',version:'0.2.0',type:'module',
    scripts:{release:'node scripts/release.ts --apply',check:'true',build:'mkdir -p .local && touch .local/source-workspace.js'}}));
  write('package-lock.json',JSON.stringify({name:'agent-yard',version:'0.2.0',lockfileVersion:3,packages:{'':{name:'agent-yard',version:'0.2.0'}}}));
  write('.gitignore','.local/\n');
  const port = run('node','-e', "require('net').createServer().listen(0,'127.0.0.1',function(){console.log(this.address().port);this.close()})").trim();
  write('server.cjs', "require('http').createServer((q,r)=>r.end('ready')).listen("+port+",'127.0.0.1',function(){require('fs').writeFileSync('../port',String(this.address().port))})");
  commit('initial import');
  git('tag','v1.0.0');
  release('--apply','--dry-run');
  assert.equal(git('tag'),'v1.0.0');
  release('--apply');
  assert.equal(git('cat-file','-t','agent-yard/v0.2.0'),'tag');
  write('../../other','x'); commit('feat!: unrelated');
  assert.equal(JSON.parse(release()).pending,false);
  write('a','x'); commit('fix: patch');
  assert.equal(JSON.parse(release()).next,'0.2.1');
  write('a','y'); commit('feat: new');
  assert.equal(JSON.parse(release()).next,'0.3.0');
  release('--apply');
  const head = git('rev-parse','HEAD');
  release('--apply');
  assert.equal(git('rev-parse','HEAD'),head);
  assert.equal(git('status','--porcelain'),'');
  assert.match(readFileSync(join(cwd,'CHANGELOG.md'),'utf8'),/feat: new/);
  // Never contact a real user manager from the fixture.
  for (const [file,body] of Object.entries({
    loginctl:'echo yes',
    systemctl:`set -eu
test -d "$XDG_DATA_HOME/agent-yard" || exit 0
cd "$XDG_DATA_HOME/agent-yard"
if [ "$2" = show ]; then
  case "$5" in
    UnitFileState) echo enabled;;
    MainPID) cat pid 2>/dev/null || echo 0;;
  esac
elif [ "$2" = restart ]; then
  echo restart >> calls
  if test -f fail; then rm fail; exit 1; fi
  if test -f pid; then kill "$(cat pid)" || true; fi
  cd -P current
  node server.cjs > /dev/null 2>&1 </dev/null &
  echo $! > ../../pid
fi`
  })) writeFileSync(join(root,file),'#!/bin/sh\n'+body+'\n',{mode:0o755});
  const service = (...args:string[]) => run(process.execPath,'scripts/service.ts',...args);
  assert.match(service('deploy','--dry-run'), /build: true/);
  const state = join(root,'data/agent-yard');
  const read = (file:string) => readFileSync(join(state,file),'utf8');
  write('.env','PORT='+port);
  try {
    service('deploy','--tag','v0.2.0');
    assert.match(service('deploy','--tag','v0.2.0'), /restart: false/);
    assert.equal(read('calls'),'restart\n');
    service('deploy','--latest');
    assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.3.0');
    service('rollback');
    assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.2.0');
    writeFileSync(join(state,'fail'),'1');
    assert.throws(()=>service('deploy'));
    assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.2.0');
  } finally {
    try { process.kill(Number(read('pid'))); } catch {}
  }
  run(process.execPath,'scripts/install-hook.ts','--automatic');
  git('switch','-qc','topic');
  write('a','z'); commit('fix: automatic');
  assert.equal(git('tag','-l','agent-yard/v0.3.1'),'');
  git('switch','-q','main');
  git('merge','--ff-only','topic');
  const latest = JSON.parse(read('../agent-yard-dist/latest.json'));
  assert.equal(latest.version,'0.3.1');
  assert.equal(git('rev-parse','HEAD'),latest.commit);
  assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.2.0');
  run(process.execPath,'scripts/yard.ts','setup');
  const yard = (...args:string[]) => run(join(root,'.local/bin/yard'),...args);
  assert.match(yard('check'), /0.3.1/);
  const bundle = join(state,'../agent-yard-dist',latest.file);
  const contents = readFileSync(bundle);
  writeFileSync(bundle,'broken');
  assert.throws(()=>yard('update'),/Checksum mismatch/);
  writeFileSync(bundle,contents);
  try {
    yard('download');
    assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.2.0');
    yard('apply');
    assert.equal(JSON.parse(read('current/manifest.json')).commit,latest.commit);
    assert.match(yard('install'),/restart: false/);
    yard('rollback');
    assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.2.0');
    // A local service build lives in releases/ too; apply matches it by commit without downloading.
    const releases = join(state,'releases');
    const downloaded = readdirSync(releases).find(name => name.startsWith('v0.3.1-'));
    assert.ok(downloaded);
    renameSync(join(releases,downloaded), join(releases,latest.commit + '-' + process.version));
    writeFileSync(join(releases,latest.commit + '-' + process.version,'.local/version.json'),'{"version":"0.3.2-dev.1+local"}');
    yard('apply');
    assert.equal(JSON.parse(read('current/manifest.json')).commit,latest.commit);
    assert.match(yard('install'),/restart: false/);
    yard('rollback');
    assert.equal(JSON.parse(read('current/manifest.json')).tag,'agent-yard/v0.2.0');
  } finally {
    try { process.kill(Number(read('pid'))); } catch {}
  }
  write('package.json',readFileSync(join(cwd,'package.json'),'utf8').replace('0.3.1','0.4.0'));
  assert.throws(()=>release(), /lockfile version/);
});

test('WSL setup distinguishes missing, disabled and pending systemd without stopping WSL', () => {
  const guide = (text:string) => systemdGuide(text, 'Ubuntu 24.04', 'yard install');
  assert.match(guide(''), /\[boot\]\nsystemd=true/);
  assert.match(guide('[boot]\nsystemd=false\n[user]\nsystemd=true'), /现有/);
  assert.match(guide('[boot]\n# systemd=true'), /sudoedit/);
  const pending = guide('[boot]\r\nsystemd = true # enabled\r\n[user]\ndefault=test');
  assert.doesNotMatch(pending, /sudoedit|--shutdown/);
  assert.match(pending, /--terminate 'Ubuntu 24.04'/);
  assert.match(pending, /yard install/);
});

test('GitHub latest redirects to release assets and package requests pin version', async t => {
  const {github,download,manifest} = await import('../../packages/host-server/src/infrastructure/updates.ts');
  const urls:string[]=[];
  t.mock.method(globalThis,'fetch',async (url:URL)=>{
    urls.push(url.href);
    if (url.hostname==='github.com') return Response.redirect('https://release-assets.githubusercontent.com/bundle',302);
    return Response.json({version:'1.2.3',file:'yard-1.2.3-linux-x64.tar.gz',arch:'x64',platform:'linux',node:'v24.5.0',sha256:'0'.repeat(64),commit:'a'.repeat(40)});
  });
  // Pin the system path so a developer's saved manual proxy does not bypass the mocked fetch.
  assert.equal((await manifest(github,{mode:'system'})).version,'1.2.3');
  await download(github,'package.tar.gz','1.2.3',{mode:'system'});
  assert.equal(urls[0],github+'/latest.json');
  assert.match(urls[2],/download\/v1\.2\.3\/package.tar.gz$/);
  t.mock.method(globalThis,'fetch',async()=>Response.redirect('https://invalid.example/'));
  await assert.rejects(manifest(github,{mode:'system'}),/Unexpected release redirect/);
});

test('update proxy validates plain endpoints and persists only on save across clients', async t => {
  const dir = mkdtempSync(join(tmpdir(),'yard-proxy-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const run = (code:string) => execFileSync(process.execPath,['--input-type=module','-e',
    "import * as u from './packages/host-server/src/infrastructure/updates.ts';"+code],
    {env:{...process.env,XDG_DATA_HOME:dir},encoding:'utf8'}).trim();
  const {parseProxy} = await import('../../packages/host-server/src/infrastructure/updates.ts');
  const manual = {mode:'manual',location:'local',address:'http://[::1]:8080'};
  for (const address of ['http://u:p@host:23','file:///tmp','http://host:0','http://host:70000','https://host:42/q'])
    assert.throws(()=>parseProxy({...manual,address}));
  const draft = 'const draft=u.parseProxy('+JSON.stringify(manual)+');';
  assert.equal(run(draft+'console.log(u.readProxy().mode)'), 'system');
  run(draft+'u.saveProxy(draft)');
  assert.deepEqual(JSON.parse(run('console.log(JSON.stringify(u.readProxy()))')),manual);
  run("u.saveProxy({mode:'direct'})");
  assert.equal(run('console.log(u.readProxy().mode)'),'direct');
});

test('package downloads use the saved update proxy setting', t => {
  const dir = mkdtempSync(join(tmpdir(), 'yard-download-proxy-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, 'bin');
  mkdirSync(bin);
  const log = join(dir, 'curl.log');
  const target = join(dir, 'package.tar.gz');
  writeFileSync(join(bin, 'curl'), '#!/bin/sh\nprintf \'%s\\n\' "$@" > "$CURL_LOG"\nprintf bundle\nprintf \'YARD:200:\\n\' >&2\n', { mode: 0o755 });
  mkdirSync(join(dir, 'agent-yard'), { recursive: true });
  writeFileSync(join(dir, 'agent-yard/update-proxy.json'), JSON.stringify({ mode: 'manual', location: 'local', address: 'http://127.0.0.1:7890' }));
  const code = "import {downloadToFile,github} from './packages/host-server/src/infrastructure/updates.ts';"
    + "globalThis.fetch=async()=>{throw new Error('direct fetch used')};"
    + `await downloadToFile(github,'package.tar.gz',${JSON.stringify(target)},'1.2.3');`;
  execFileSync(process.execPath, ['--input-type=module', '-e', code], {
    env: { ...process.env, XDG_DATA_HOME: dir, PATH: bin + ':' + process.env.PATH, CURL_LOG: log },
  });
  assert.equal(readFileSync(target, 'utf8'), 'bundle');
  const args = readFileSync(log, 'utf8');
  assert.match(args, /--proxy\nhttp:\/\/127\.0\.0\.1:7890/);
  assert.match(args, /package\.tar\.gz/);
});
