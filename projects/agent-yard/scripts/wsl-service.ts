import { execFileSync } from 'node:child_process';
import { userInfo } from 'node:os';
import { createHash } from 'node:crypto';

export function wslTask(distro: string, user: string, mode: string, remove = false) {
  if (!/^[\w. -]+$/.test(distro) || !/^[\w.-]+$/.test(user)) throw Error('Unsupported WSL account or distribution name');
  const id = createHash('sha256').update(JSON.stringify([distro,user])).digest('hex').slice(0,16);
  const args = '--distribution "' + distro + '" --user "' + user + '" --exec flock -n -E 0 /run/user/' +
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
