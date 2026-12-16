import { existsSync, readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { release, userInfo } from 'node:os';
import { createHash } from 'node:crypto';

export function wslTask(distro: string, user: string, mode: string, remove = false) {
  if (!/^[\w. -]+$/.test(distro) || !/^[\w.-]+$/.test(user)) throw Error('Unsupported WSL account or distribution name');
  const id = createHash('sha256').update(JSON.stringify([distro,user])).digest('hex').slice(0,16);
  // Some WSL builds treat redundant quotes in scheduled task arguments as literal characters.
  const distribution = distro.includes(' ') ? '"' + distro + '"' : distro;
  const args = '--distribution ' + distribution + ' --user ' + user + ' --exec flock -n -E 0 /run/user/' +
    process.getuid!() + '/yard-keepalive.lock sleep infinity';
  return `
$ErrorActionPreference = 'Stop'
$owner = [System.Security.Principal.WindowsIdentity]::GetCurrent()
$name = "Agent-Yard-${id}-$($owner.User.Value)"
$marker = 'Agent Yard WSL keepalive v1'
$tasks = @(Get-ScheduledTask)
$task = $tasks | Where-Object { $_.TaskName -eq $name -and $_.TaskPath -eq '\\' }
if ($task -and $task.Description -ne $marker) { throw 'Task name conflict' }
if ($${remove}) {
  if ($task) {
    Stop-ScheduledTask -InputObject $task
    Unregister-ScheduledTask -InputObject $task -Confirm:$false
  }
  return
}
if ('${mode}' -eq 'external') {
  if ($task) { throw 'Remove the managed task before switching to external mode' }
  return
}
if (!$task -and '${mode}' -eq 'auto') {
  $distro = [regex]::Escape('${distro}')
  $selector = '(?:^|\\s)(?:-d|--distribution)[=\\s]+"?' + $distro + '"?(?:\\s|$)'
  $others = @($tasks | Where-Object { $_.State -ne 'Disabled' -and
    ($_.Triggers.CimClass.CimClassName -match 'LogonTrigger|BootTrigger') } | ForEach-Object { $_.Actions } |
    Where-Object { ($_.Execute + ' ' + $_.Arguments) -match '\\bwsl(\\.exe)?\\b' })
  $startup = @(Get-CimInstance Win32_StartupCommand | Where-Object { $_.Command -match '\\bwsl(\\.exe)?\\b' })
  foreach ($candidate in $others) {
    if ($candidate.Execute -match '(^|[\\\\/])wsl(\\.exe)?$' -and $candidate.Arguments -match $selector -and
        $candidate.Arguments -match '\\s(?:--exec|-e)\\s+(?:/usr/bin/|/bin/)?sleep\\s+infinity\\s*$') {
      Write-Output 'Reusing existing WSL keepalive'
      return
    }
  }
  if ($others.Count -or $startup.Count) { throw 'Existing WSL startup detected. Choose --wsl-mode external or managed.' }
}
$arguments = '${args}'
$exe = Join-Path $env:SystemRoot 'System32\\wsl.exe'
if ($task -and $task.State -eq 'Disabled') { Enable-ScheduledTask -InputObject $task | Out-Null }
if (!$task -or $task.Settings.MultipleInstances -ne 'IgnoreNew' -or $task.Actions[0].Arguments -ne $arguments -or $task.Actions[0].Execute -ne $exe) {
  $action = New-ScheduledTaskAction -Execute $exe -Argument $arguments
  $trigger = New-ScheduledTaskTrigger -AtLogOn -User $owner.Name
  $settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 5 -RestartInterval (New-TimeSpan -Minutes 1) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName $name -Description $marker -Action $action -Trigger $trigger -Settings $settings -User $owner.Name -Force | Out-Null
}
if (!$task -or $task.State -ne 'Running') { Start-ScheduledTask -TaskName $name }
`;
}
export function configureWsl(mode: string, remove = false) {
  const distro = process.env.WSL_DISTRO_NAME;
  if (!distro) return;
  const script = wslTask(distro, userInfo().username, mode, remove);
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand',
    Buffer.from(script, 'utf16le').toString('base64')], { stdio: 'inherit' });
}

export function systemdGuide(config: string, distro: string, retry: string) {
  let boot = false, configured = false, hasBoot = false;
  for (const raw of config.split('\n')) {
    const line = raw.split(/[;#]/, 1)[0].trim().toLowerCase();
    if (line.startsWith('[')) {
      boot = line === '[boot]';
      hasBoot ||= boot;
    }
    if (boot && /^systemd\s*=/.test(line)) configured = /^systemd\s*=\s*true$/.test(line);
  }
  const name = distro ? "'" + distro.replaceAll("'", "''") + "'" : '<发行版名称>';
  return [
    configured ? '已配置 systemd=true，当前 WSL 尚未用 systemd 启动。' :
      'WSL 未启用 systemd。请运行 sudoedit /etc/wsl.conf，保留其他设置，' +
      (hasBoot ? '在现有 [boot] 段中设置 systemd=true。' : '添加以下两行：\n[boot]\nsystemd=true'),
    '保存工作后在 Windows PowerShell 中执行以下命令。第一条会停止该发行版的全部进程。',
    ...(distro ? [] : ['先运行 wsl.exe --list --verbose 确认发行版名称并替换占位符。']),
    'wsl.exe --terminate ' + name,
    'wsl.exe --distribution ' + name,
    '重新进入 WSL 后运行 ' + retry + '，完成 Yard 服务与登录自启配置。',
    '若仍未生效，请用 wsl.exe --version 检查 WSL 版本，并确认发行版已安装 systemd 和 systemd-sysv。',
  ].join('\n');
}

export function readyForService(action: string, retry: string) {
  if (!['install','deploy','update','apply','doctor','status','start','restart','rollback'].includes(action)) return true;
  const distro = process.env.WSL_DISTRO_NAME || '';
  if (!distro && !/microsoft|wsl/i.test(release())) return true;
  let message = '';
  if (readFileSync('/proc/1/comm','utf8').trim() !== 'systemd') {
    message = systemdGuide(existsSync('/etc/wsl.conf') ? readFileSync('/etc/wsl.conf','utf8') : '', distro, retry);
  } else if (spawnSync('systemctl',['--user','show-environment'],{stdio:'ignore',timeout:5000}).status !== 0) {
    message = 'systemd 已启动，但当前用户会话不可用。请以普通用户重新进入 WSL，确认 systemctl --user status 可用后运行 ' + retry;
  }
  if (!message) return true;
  console.error(message);
  process.exitCode = 2;
  return false;
}
