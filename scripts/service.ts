import {createConnection} from 'node:net';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, readdirSync, statSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, userInfo } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseArgs, parseEnv } from 'node:util';
import { setTimeout as wait } from 'node:timers/promises';
import { git, plan, prefix, tags, versionAt } from './release.ts';
import { configureWsl, readyForService } from './wsl-service.ts';

const source = process.cwd();
const root = join(process.env.XDG_DATA_HOME || join(homedir(), '.local/share'), 'agent-yard');
const releases = join(root, 'releases');
const name = 'agent-yard.service';
const unit = join(process.env.XDG_CONFIG_HOME || join(homedir(), '.config'), 'systemd/user', name);
const current = join(root, 'current');
const previous = join(root, 'previous');
const marker = '# Managed by Agent Yard\n';
const read = (file: string) => existsSync(file) ? readFileSync(file, 'utf8') : '';
const ctl = (...args: string[]) => execFileSync('systemctl', ['--user', ...args], { encoding: 'utf8' }).trim();
const show = (key: string) => ctl('show', name, '-p', key, '--value');
const run = (command: string, args: string[], cwd = source) => execFileSync(command, args, { cwd, stdio: 'inherit' });
const env = { ...parseEnv(read('.env')), ...parseEnv(read('.local/chrome.env')) };
const data = resolve(env.AGENTS_DATA_DIR || '.local');
const settings = join(root, 'port');
let port = Number(read(settings) || env.PORT || 8765);
function installed() {
  if (!existsSync(releases)) return [];
  return readdirSync(releases, {withFileTypes:true}).filter(d => d.isDirectory()).flatMap(d => {
    const dir = join(releases,d.name);
    try {
      const file = join(dir,'manifest.json');
      const manifest = JSON.parse(read(file));
      if (!/^[a-f0-9]{40,64}$/.test(manifest.commit) || !manifest.node) return [];
      return [{dir, manifest, date:statSync(file).mtimeMs}];
    } catch { return []; }
  }).sort((a,b) => b.date-a.date);
}
function prune(preview: boolean) {
  const keep = new Set([current,previous].filter(p => existsSync(p)).map(p => realpathSync(p)));
  const pid=daemonPid();
  // A deferred daemon may predate both current and previous. Preserve it in
  // addition to the normal retention window; fail closed if /proc is unavailable.
  let activeDir:string|undefined;
  if(pid>0){try{activeDir=realpathSync(`/proc/${pid}/cwd`);}catch{return;}}
  for (const {dir} of installed()) {
    if (keep.size < 3) keep.add(dir);
    if (activeDir===realpathSync(dir)) keep.add(dir);
    if (keep.has(dir) || data === dir || data.startsWith(dir + '/')) continue;
    console.log('Prune',dir);
    if (!preview) rmSync(dir,{recursive:true});
  }
}
function toolsDoctor(fix: boolean) {
  const base = existsSync(current) ? current : source;
  const bundledTool = join(base, '.local/configure-native-tools.mjs');
  const scriptPath = existsSync(bundledTool) ? bundledTool : join(base, 'scripts/dev/configure-native-tools.ts');
  const args = ['--env-file-if-exists=.env', scriptPath, '--data-dir', data];
  if (existsSync(current)) {
    const dir = join(current,'runtimes/app-tools');
    const adapters = readdirSync(dir).map(v => join(dir,v,'server.mjs')).filter(p=>existsSync(p));
    if (adapters.length === 1) args.push('--adapter',adapters[0]);
  }
  if (fix) args.push('--repair','--apply');
  const result = JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8'}));
  console.log({ tools:result.tools.length, hostReady:result.hostReady, registration:result.existingDefinition,
    write:result.writeState, backup:result.backupPath });
  if (!result.hostReady) throw Error('App tools unavailable');
}

/**
 * Deterministic PATH for the service unit. The unit is regenerated on every
 * deploy, and in-app updates inherit the service's own environment, so the
 * PATH must come from a stable baseline rather than the deploying process:
 * the running Node, ~/.local/bin (login shells add it, systemd does not), and
 * the standard system directories.
 */
export function servicePath(home: string = homedir(), executable: string = process.execPath): string {
  return [...new Set([
    dirname(executable),
    join(home, '.local', 'bin'),
    '/usr/local/sbin', '/usr/local/bin', '/usr/sbin', '/usr/bin', '/sbin', '/bin',
  ])].join(':');
}

const acpName = 'agent-yard-acp.service';
const acpUnit = join(dirname(unit), acpName);
const acpSocketPath = join(data, 'acp-daemon.sock');
export interface AcpDaemonUpgradeDecision {
  action: 'start' | 'skip' | 'restart' | 'defer';
  reason: string;
}
export function decideAcpDaemonUpgrade(input: {
  running: boolean;
  runningSha256: string | null;
  targetSha256: string | null;
  activeTurns: number;
  pendingApprovals: number;
  force?: boolean;
}): AcpDaemonUpgradeDecision {
  if (!input.running) return { action: 'start', reason: 'ACP daemon not running' };
  if (!input.force && input.runningSha256 && input.runningSha256 === input.targetSha256)
    return { action: 'skip', reason: 'ACP daemon SHA-256 unchanged' };
  if (input.force || (input.activeTurns === 0 && input.pendingApprovals === 0))
    return { action: 'restart', reason: input.force ? 'Forced ACP restart' : 'ACP daemon idle' };
  return {
    action: 'defer',
    reason: `ACP upgrade deferred: ${input.activeTurns} active turns, ${input.pendingApprovals} pending approvals. Run yard acp-restart when idle.`,
  };
}
export function acpDaemonDefinition(
  options: {
    currentDir?: string;
    sourceDir?: string;
    dataDir?: string;
    socketPath?: string;
    nodeExecutable?: string;
    path?: string;
  } = {},
) {
  const quote = (s: string) => JSON.stringify(s.replaceAll('%', '%%'));
  const dir = options.dataDir ?? data;
  const node = options.nodeExecutable ?? process.execPath;
  const args = [node, '--env-file-if-exists=' + join(options.sourceDir ?? source, '.env'), '.local/acp-daemon.mjs'];
  return (
    marker +
    `[Unit]
Description=Agent Yard ACP daemon

[Service]
WorkingDirectory=${(options.currentDir ?? current).replaceAll('%', '%%')}
Environment=${quote('PATH=' + (options.path ?? servicePath(homedir(), node)))}
Environment=${quote('AGENTS_DATA_DIR=' + dir)}
Environment=${quote('AGENTS_ACP_SOCKET=' + (options.socketPath ?? join(dir, 'acp-daemon.sock')))}
ExecStart=:${args.map(quote).join(' ')}
Restart=on-failure
RestartSec=3
UMask=0077

[Install]
WantedBy=default.target
`
  );
}
function daemonPid() {
  try {
    return Number(ctl('show', acpName, '-p', 'MainPID', '--value')) || 0;
  } catch {
    return 0;
  }
}
type DaemonInfo = { pid: number; bundleSha256: string | null; activeTurns: number; pendingApprovals: number };
function daemonInfo(timeoutMs = 750): Promise<DaemonInfo | null> {
  return new Promise((resolve) => {
    const socket = createConnection(acpSocketPath);
    let buffer = '';
    const finish = (value: DaemonInfo | null) => {
      clearTimeout(timer);
      socket.destroy();
      resolve(value);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    socket.on('error', () => finish(null));
    socket.once('close', () => finish(null));
    socket.on('connect', () => socket.write('{"jsonrpc":"2.0","id":1,"method":"daemon/info","params":{}}\n'));
    socket.setEncoding('utf8');
    socket.on('data', (chunk) => {
      buffer += chunk;
      if (!buffer.includes('\n')) return;
      try {
        finish(JSON.parse(buffer.split('\n')[0]!).result ?? null);
      } catch {
        finish(null);
      }
    });
  });
}
async function upgradeDaemon(manual = false, force = false, dry = false) {
  const info = await daemonInfo();
  const pid = daemonPid();
  if (pid && !info && !force) {
    if (manual) throw Error('Cannot verify active ACP turns; refusing restart');
    console.log('ACP: defer ACP daemon status unavailable; keeping running daemon');
    return;
  }
  if (manual && !force && info && (info.activeTurns || info.pendingApprovals))
    throw Error(
      `ACP restart refused: ${info.activeTurns} active turns, ${info.pendingApprovals} pending approvals. Use --force to interrupt.`,
    );
  const decision = decideAcpDaemonUpgrade({
    running: !!info || !!pid,
    runningSha256: info?.bundleSha256 ?? null,
    targetSha256: read(join(current, '.local/acp-daemon.sha256')).trim() || null,
    activeTurns: info?.activeTurns ?? 0,
    pendingApprovals: info?.pendingApprovals ?? 0,
    force: manual,
  });
  console.log('ACP:', decision.action, decision.reason);
  if (dry || decision.action === 'skip' || decision.action === 'defer') return;
  ctl(decision.action, acpName);
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    if (await daemonInfo(Math.min(750, deadline - Date.now()))) return;
    await wait(Math.min(150, deadline - Date.now()));
  }
  throw Error('ACP daemon did not become ready within 15s');
}

export function definition(options: { acpSocketPath?: string; supervised?: boolean } = {}) {
  const quote = (s: string) => JSON.stringify(s.replaceAll('%', '%%'));
  const useSupervisor = options.supervised ?? existsSync(join(current, '.local/supervisor.mjs'));
  const args = [
    process.execPath,
    '--env-file-if-exists=' + join(source, '.env'),
    '--env-file-if-exists=' + join(source, '.local/chrome.env'),
    useSupervisor ? '.local/supervisor.mjs' : 'packages/host-server/src/server.ts',
  ];
  const path = servicePath();
  return (
    marker +
    `[Unit]
Description=Agent Yard
${options.acpSocketPath ? 'Wants=agent-yard-acp.service\nAfter=agent-yard-acp.service\n' : ''}StartLimitIntervalSec=60
StartLimitBurst=5

[Service]
WorkingDirectory=${current.replaceAll('%', '%%')}
Environment=${quote('PATH=' + path)}
Environment=${quote('AGENTS_DATA_DIR=' + data)}
${useSupervisor ? 'Environment=' + quote('YARD_SUPERVISOR_ROOT=' + root) + '\n' : ''}${options.acpSocketPath ? 'Environment=' + quote('AGENTS_ACP_SOCKET=' + options.acpSocketPath) + '\n' : ''}Environment=PORT=${port}
ExecStart=:${args.map(quote).join(' ')}
${useSupervisor ? 'ExecReload=/bin/kill -USR2 $MAINPID\n' : ''}Restart=on-failure
RestartSec=5
UMask=0077

[Install]
WantedBy=default.target
`
  );
}

function link(path: string, dest: string) {
  const tmp = path + '.next';
  rmSync(tmp, { force: true });
  symlinkSync(dest, tmp);
  renameSync(tmp, path);
}
function build(commit: string, target: string, tag: string) {
  const stage = mkdtempSync(join(root, 'stage-'));
  try {
    const archive = join(stage, 'source.tar');
    run('git', ['archive', '-o', archive, commit, '--', '.']);
    run('tar', ['-xf', archive], stage);
    rmSync(archive);
    run('npm', ['ci', '--no-audit'], stage);
    execFileSync('npm',['run','build'],{cwd:stage,stdio:'inherit',env:{...process.env,YARD_RELEASE_BUILD:'1'}});
    if (!tag) writeFileSync(join(stage,'.local/version.json'),JSON.stringify({version:plan().display}));
    writeFileSync(join(stage, 'manifest.json'), JSON.stringify({ tag, commit, node: process.version, acpDaemonSha256:read(join(stage,'.local/acp-daemon.sha256')).trim()||undefined }));
    renameSync(stage, target);
  } finally { rmSync(stage, { force: true, recursive: true }); }
}
async function readHealth(): Promise<{ bootId?: string; supervised?: boolean; version?: string } | null> {
  try {
    const response = await fetch('http://127.0.0.1:' + port + '/api/yard/health', {
      headers: { Origin: 'http://127.0.0.1:' + port },
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { status?: string; bootId?: string; supervised?: boolean; version?: string };
    if (body.status !== 'ok') return null;
    return {
      bootId: response.headers.get('x-yard-boot-id') || body.bootId,
      supervised: Boolean(body.supervised),
      version: body.version,
    };
  } catch {
    return null;
  }
}

async function healthy(target: string, previousBootId?: string) {
  const pid = show('MainPID');
  if (pid === '0') return false;
  try {
    const h = await readHealth();
    if (h) {
      if (previousBootId && h.bootId === previousBootId) return false;
      if (h.supervised) return pid === show('MainPID');
    }
    if (realpathSync('/proc/' + pid + '/cwd') !== target) return false;
    const response = await fetch('http://127.0.0.1:' + port + '/', {
      headers: { Origin: 'http://127.0.0.1:' + port }, signal: AbortSignal.timeout(1500)
    });
    await response.body?.cancel();
    return response.ok && pid === show('MainPID');
  } catch { return false; }
}

async function main() {
  const { values: opts, positionals } = parseArgs({ allowPositionals: true, options: {
    'dry-run': { type: 'boolean' }, tag: { type: 'string' }, head: { type: 'boolean' },
    latest: { type: 'boolean' }, fix:{type:'boolean'}, port:{type:'string'}, force:{type:'boolean'}, 'wsl-mode': { type: 'string' }
  } });
  const [requested = 'status'] = positionals;
  const action = requested === 'update' ? 'deploy' : requested;
  if (!readyForService(action, 'npm run service -- install')) return;
  if (opts.port !== undefined) port = Number(opts.port);
  if (opts.fix && action !== 'doctor') throw Error('--fix is for doctor');
  const dry = opts['dry-run'];
  if (positionals.length > 1 || [opts.head, opts.tag !== undefined, opts.latest].filter(Boolean).length > 1)
    throw Error('Choose a single target');
  if(action==='acp-status')return console.log(await daemonInfo()??'ACP daemon unavailable');
  if (action === 'versions') return console.log({available:process.env.YARD_CLIENT ? [] : tags(),installed:installed()});
  if (action === 'logs') return run('journalctl', ['--user', '-u', name, '-n', '80']);
  const info = () => ({ unit: show('FragmentPath'), state: show('ActiveState'), enabled: show('UnitFileState'),
    release: read(join(current, 'manifest.json')), data, port, wsl: process.env.WSL_DISTRO_NAME });
  if (action === 'status' || action === 'doctor') {
    console.log(info());
    if (existsSync(current)) console.log('Healthy:',await healthy(realpathSync(current)));
    console.log('Previous:',read(join(previous,'manifest.json')) || 'none');
    if (action === 'doctor') {
      if (!process.env.YARD_CLIENT) console.log('Checkout:', plan().display);
      console.log('Linger:', execFileSync('loginctl', ['show-user', userInfo().username, '-p', 'Linger', '--value'], {encoding:'utf8'}).trim());
      run(env.AGENTS_CODEX_BIN || 'codex', ['--version']);
      toolsDoctor(Boolean(opts.fix && !dry));
    }
    return;
  }
  if (!dry && !process.env.YARD_DEPLOY_LOCKED) {
    mkdirSync(root, { recursive: true, mode: 0o700 });
    const result = spawnSync('flock', ['-n', '-E', '75', join(root, 'deploy.lock'), process.execPath, ...process.argv.slice(1)],
      { stdio: 'inherit', env: { ...process.env, YARD_DEPLOY_LOCKED: '1' } });
    if (result.error) throw result.error;
    if (result.status === 75) throw Error('Deployment already in progress');
    process.exitCode = result.status ?? 1;
    return;
  }
  if(action==='acp-restart'){if(!read(acpUnit).startsWith(marker))throw Error('Install a managed ACP service first');return upgradeDaemon(true,!!opts.force,!!dry);}
  if (action === 'prune') return prune(Boolean(dry));
  const oldUnit = read(unit);
  const fragment = show('FragmentPath');
  if ((fragment && fragment !== unit && action !== 'prepare') || (existsSync(unit) && !oldUnit.startsWith(marker)))
    throw Error('Unmanaged or transient service detected: ' + fragment + '. Arrange an idle migration first.');
  const reuse = action === 'install' && !opts.head && !opts.tag && !opts.latest && existsSync(current);
  const modeFile = join(root, 'wsl-mode');
  const mode = opts['wsl-mode'] ?? (read(modeFile) || 'auto');
  if (!['managed','external','auto'].includes(mode)) throw Error('Invalid WSL mode');
  if (['start','stop','restart','uninstall'].includes(action)) {
    if (dry) return console.log(action);
    if (action !== 'uninstall') {
      if (!oldUnit) throw Error('Install the service first');
      ctl(action, name);
    } else {
      configureWsl(mode, true);
      let removed = false;
      if (oldUnit) { ctl('disable', '--now', name); rmSync(unit); removed = true; }
      if (read(acpUnit).startsWith(marker)) { ctl('disable', '--now', acpName); rmSync(acpUnit); removed = true; }
      if (removed) ctl('daemon-reload');
    }
    return;
  }
  if (!['install','deploy','rollback','prepare'].includes(action)) throw Error('Unknown command ' + action);
  const old = existsSync(current) ? realpathSync(current) : '';
  let target: string;
  let tag = '', commit = '';
  if (reuse || process.env.YARD_BUNDLE) {
    target = reuse ? old : realpathSync(process.env.YARD_BUNDLE!);
    if (dirname(target) !== releases || !read(join(target,'manifest.json'))) throw Error('Invalid bundle');
  } else if (action === 'rollback') {
    target = realpathSync(previous);
    if (dirname(target) !== releases || !read(join(target,'manifest.json'))) throw Error('Invalid previous release');
  } else {
    if (opts.head) {
      if (git('status', '--porcelain', '--', '.')) throw Error('Commit Yard changes before deploying HEAD');
      commit = git('rev-parse', 'HEAD');
    } else {
      tag = opts.tag ? prefix() + opts.tag.replace(/^v/, '') : tags()[0];
      if (!tag || !tags().includes(tag)) throw Error('No matching stable Yard tag. Fetch tags or publish a release first.');
      commit = git('rev-parse', 'refs/tags/' + tag + '^{commit}');
      if (prefix() + versionAt(commit) !== tag) throw Error('Tag/version mismatch');
    }
    target = join(releases, (tag.split('/').pop() || commit) + '-' + process.version);
    if (tag && installed().some(r => r.manifest.tag === tag && r.manifest.commit !== commit)) throw Error('Tag moved: ' + tag);
    if (opts.force) target += '-' + Date.now();
    else target = installed().find(r => r.manifest.tag === tag && r.manifest.commit === commit && r.manifest.node === process.version)?.dir || target;
    const saved = read(join(target, 'manifest.json'));
    if (saved && JSON.parse(saved).commit !== commit) throw Error('Tag moved: ' + tag);
  }
  const hasDaemon=()=>existsSync(join(target,'.local/acp-daemon.mjs'));
  const hasSupervisor=()=>existsSync(join(target,'.local/supervisor.mjs'));
  let desired = definition({ ...(hasDaemon()?{acpSocketPath}:{}), supervised: hasSupervisor() });
  let changed = oldUnit !== desired;
  let restart = changed || target !== old || !(await healthy(target));
  console.log({ target, build: !existsSync(target), updateUnit: changed, restart, mode });
  if (dry) return;
  if (process.platform !== 'linux') throw Error('Use Linux or WSL2 with systemd');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PORT in .env');
  mkdirSync(releases, { recursive: true });
  if (!existsSync(target)) build(commit, target, tag);
  if (!existsSync(join(target, '.local/source-workspace.js'))) throw Error('Incomplete release');
  if (action === 'prepare') return;
  const oldAcpUnit=read(acpUnit);
  if(hasDaemon() || hasSupervisor()){
    if(hasDaemon() && existsSync(acpUnit)&&!oldAcpUnit.startsWith(marker))throw Error('Unmanaged ACP unit');
    desired=definition({ ...(hasDaemon()?{acpSocketPath}:{}), supervised: hasSupervisor() });changed=oldUnit!==desired;restart=restart||changed;
  }
  configureWsl(mode);
  if (process.env.WSL_DISTRO_NAME) writeFileSync(modeFile, mode);
  if (execFileSync('loginctl', ['show-user', userInfo().username, '-p', 'Linger', '--value'], { encoding:'utf8' }).trim() !== 'yes')
    run('loginctl', ['enable-linger', userInfo().username]);
  try {
    if (target !== old) link(current, target);
    if(hasDaemon()){
      const next=acpDaemonDefinition();
      if(next!==oldAcpUnit){
        mkdirSync(dirname(acpUnit),{recursive:true});
        writeFileSync(acpUnit+'.next',next);renameSync(acpUnit+'.next',acpUnit);ctl('daemon-reload');
      }
      if (ctl('show', acpName, '-p', 'UnitFileState', '--value') !== 'enabled') ctl('enable', acpName);
      await upgradeDaemon();
    }
    if (changed) {
      mkdirSync(dirname(unit), { recursive: true });
      writeFileSync(unit + '.next', desired);
      renameSync(unit + '.next', unit);
      ctl('daemon-reload');
    }
    if (show('UnitFileState') !== 'enabled') ctl('enable', name);
    if (!restart) return;
    const beforeHealth = !changed && hasSupervisor() ? await readHealth() : null;
    const useReload = Boolean(beforeHealth?.supervised && beforeHealth.bootId && oldUnit.includes('ExecReload='));
    if (useReload) {
      ctl('reload', name);
    } else {
      ctl('restart', name);
    }
    for (let i = 0; i < 75; i++) {
      if (await healthy(target, useReload ? beforeHealth?.bootId : undefined)) {
        if (old && old !== target) link(previous, old);
        writeFileSync(join(root,'config-source'),source);
        if (opts.port !== undefined) writeFileSync(settings,String(port));
        try { prune(false); } catch (err) { console.warn('Prune failed',err); }
        return;
      }
      await wait(useReload ? 400 : 1000);
    }
    throw Error('Yard startup failed');
  } catch (err) {
    if (old) link(current, old);
    else rmSync(current, { force: true });
    if(hasDaemon()&&read(acpUnit)!==oldAcpUnit){
      if(oldAcpUnit)writeFileSync(acpUnit,oldAcpUnit);else rmSync(acpUnit,{force:true});
      ctl('daemon-reload');
    }
    if (oldUnit) {
      writeFileSync(unit, oldUnit);
      ctl('daemon-reload');
      ctl('restart', name);
    } else if (existsSync(unit)) {
      ctl('disable', '--now', name);
      rmSync(unit);
      ctl('daemon-reload');
    }
    throw err;
  }
}
if (import.meta.main) await main();
