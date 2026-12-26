import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  activityForItem,
  activityIconsForItem,
  formatCommandSemantics,
  parseCommandSemantics,
  semanticActionCategory,
  sshCommandDetails,
  type ParsedCommand,
} from '@agent-yard/agent-core';

const item = (id: string, fields: Record<string, unknown>): AppServerItem => ({
  id,
  type: typeof fields.type === 'string' ? fields.type : 'commandExecution',
  ...fields,
});

function parsed(command: string): ParsedCommand {
  const value = parseCommandSemantics(command);
  assert.ok(value, `expected command to parse: ${command}`);
  return value;
}

function sshParsed(command: string) {
  const value = parsed(command);
  assert.equal(value.kind, 'ssh');
  if (value.kind !== 'ssh') throw new Error('expected SSH semantics');
  return value;
}

function semanticFields(command: string): Record<string, unknown> {
  return parsed(command) as unknown as Record<string, unknown>;
}

test('parses the screenshot SSH exploration as a safe composite and keeps a clean inner command', () => {
  const command = [
    'ssh fayu-dev "cd projects/research_platform/research_backend',
    '&& echo === GENERAL ===',
    "&& grep -n '^#' app/main.md",
    "&& grep -rnE 'pdf_tools' app/ | grep -v __pycache__ | head -n 60",
    '&& head -n 50 app/knowledge.md"',
  ].join(' ');
  const value = sshParsed(command);

  assert.equal(value.host, 'fayu-dev');
  assert.equal(value.cwd, 'projects/research_platform/research_backend');
  assert.deepEqual(value.inner, { kind: 'explore', actions: ['search', 'read'] });
  assert.match(value.innerCommand ?? '', /^echo === GENERAL === &&/);
  assert.match(value.innerCommand ?? '', /grep -rnE/);
  assert.match(value.innerCommand ?? '', /head -n 50 app\/knowledge\.md/);
  assert.equal('rawInner' in value, false);
  assert.equal(semanticActionCategory(value), 'explore');
  assert.deepEqual(activityIconsForItem(item('screenshot-ssh', {
    command,
    commandActions: [],
    status: 'completed',
  })), { original: 'searchFiles', alternate: 'search' });
});

test('unwraps shell, env and timeout prefixes before parsing local and SSH commands', () => {
  assert.deepEqual(parsed(`/bin/bash -lc "ssh tsk@fayu-dev 'cd /home/tsk/projects/datgs && ls src'"`), {
    kind: 'ssh',
    user: 'tsk',
    host: 'fayu-dev',
    cwd: 'projects/datgs',
    inner: { kind: 'listFiles', path: 'src' },
    innerCommand: 'ls src',
  });
  assert.deepEqual(parsed('env -u CUDA_VISIBLE_DEVICES timeout 30 ssh fayu-dev "rg -n foo src"'), {
    kind: 'ssh',
    host: 'fayu-dev',
    inner: { kind: 'search', query: 'foo', path: 'src' },
    innerCommand: 'rg -n foo src',
  });
  assert.deepEqual(parsed(`KEY=value /bin/zsh -lc 'cd /tmp && cat README.md'`), {
    kind: 'read',
    name: 'README.md',
    path: 'README.md',
  });
});

test('recognizes the six declared action families with their public fields', () => {
  assert.deepEqual(parsed('cat README.md'), { kind: 'read', name: 'README.md', path: 'README.md' });
  assert.deepEqual(parsed('git grep -n foo src'), { kind: 'search', query: 'foo', path: 'src' });
  assert.deepEqual(parsed('tree -L 2 src'), { kind: 'listFiles', path: 'src' });

  assert.deepEqual(parsed('pytest tests/test_auth.py -q'), {
    kind: 'test', runner: 'pytest', mode: 'test', target: 'test_auth.py',
  });
  assert.deepEqual(parsed('npm run typecheck'), { kind: 'test', runner: 'tsc', mode: 'typecheck' });
  const ruff = semanticFields('ruff check packages');
  assert.equal(ruff.kind, 'test');
  assert.equal(ruff.runner, 'ruff');
  assert.equal(ruff.mode, 'lint');
  for (const [command, runner] of [
    ['python -m unittest tests/test_auth.py', 'unittest'],
    ['node --test test/auth.test.js', 'node'],
    ['npm test', 'npm'],
    ['pnpm test', 'pnpm'],
    ['vitest run test/auth.test.ts', 'vitest'],
    ['jest test/auth.test.ts', 'jest'],
  ] as const) {
    const testSemantics = semanticFields(command);
    assert.equal(testSemantics.kind, 'test');
    assert.equal(testSemantics.runner, runner);
    assert.equal(testSemantics.mode, 'test');
  }
  assert.deepEqual(parsed('uv run pytest tests/test_auth.py -q'), {
    kind: 'test', runner: 'pytest', mode: 'test', target: 'test_auth.py',
  });
  assert.deepEqual(parsed('conda run -n data pytest tests/test_auth.py -q'), {
    kind: 'test', runner: 'pytest', mode: 'test', target: 'test_auth.py',
  });

  assert.deepEqual(parsed('git status --short'), {
    kind: 'git', operation: 'status', readOnly: true,
  });
  const commit = semanticFields('git commit -am "save"');
  assert.equal(commit.kind, 'git');
  assert.equal(commit.operation, 'commit');
  assert.equal(commit.readOnly, false);

  assert.deepEqual(parsed('python3 scripts/train.py'), {
    kind: 'python', mode: 'script', script: 'scripts/train.py',
  });
  assert.deepEqual(parsed('conda run -n data python -c "print(1)"'), {
    kind: 'python', mode: 'inline', code: 'print(1)', environment: 'data',
  });

  assert.deepEqual(parsed('npm run build:host'), { kind: 'build', tool: 'npm', action: 'build' });
  assert.deepEqual(parsed('npm ci'), { kind: 'build', tool: 'npm', action: 'install' });
  assert.deepEqual(parsed('pip install -r requirements.txt'), { kind: 'build', tool: 'pip', action: 'install' });
  assert.deepEqual(parsed('uv sync'), { kind: 'build', tool: 'uv', action: 'sync' });

  const gpu = semanticFields('nvidia-smi');
  assert.equal(gpu.kind, 'ops');
  assert.equal(gpu.tool, 'nvidia-smi');
  for (const [command, tool] of [
    ['journalctl -u agent-yard.service', 'journalctl'],
    ['ps aux', 'ps'],
    ['ss -ltn', 'ss'],
  ] as const) {
    const ops = semanticFields(command);
    assert.equal(ops.kind, 'ops');
    assert.equal(ops.tool, tool);
  }
  assert.deepEqual(parsed('systemctl restart agent-yard.service'), {
    kind: 'ops', tool: 'systemctl', action: 'restart', target: 'agent-yard.service',
  });
  assert.deepEqual(parsed('docker ps'), { kind: 'ops', tool: 'docker', action: 'ps' });
});

test('reduces multiple clauses by declared priority and keeps the last equal-weight action', () => {
  const testWins = parsed('git status --short && pytest tests/test_auth.py -q');
  assert.deepEqual(testWins, {
    kind: 'test', runner: 'pytest', mode: 'test', target: 'test_auth.py',
  });

  assert.deepEqual(parsed('pytest tests/test_auth.py -q && npm run build:host'), {
    kind: 'test', runner: 'pytest', mode: 'test', target: 'test_auth.py',
  });
  assert.deepEqual(parsed('npm run build:host && pytest tests/test_auth.py -q'), {
    kind: 'test', runner: 'pytest', mode: 'test', target: 'test_auth.py',
  });
  assert.deepEqual(parsed('npm run build:host && git add src/app.ts'), {
    kind: 'build', tool: 'npm', action: 'build',
  });
  assert.deepEqual(parsed('git add src/app.ts && npm run build:host'), {
    kind: 'build', tool: 'npm', action: 'build',
  });
  assert.deepEqual(parsed('git add src/app.ts && python3 scripts/train.py'), {
    kind: 'git', operation: 'add', readOnly: false, target: 'app.ts',
  });
  assert.deepEqual(parsed('python3 scripts/train.py && git add src/app.ts'), {
    kind: 'git', operation: 'add', readOnly: false, target: 'app.ts',
  });
  assert.deepEqual(parsed('python3 scripts/train.py && systemctl status agent-yard.service'), {
    kind: 'python', mode: 'script', script: 'scripts/train.py',
  });
  assert.deepEqual(parsed('systemctl status agent-yard.service && python3 scripts/train.py'), {
    kind: 'python', mode: 'script', script: 'scripts/train.py',
  });
  assert.deepEqual(parsed('systemctl status agent-yard.service && git diff --stat'), {
    kind: 'ops', tool: 'systemctl', action: 'status', target: 'agent-yard.service',
  });
  assert.deepEqual(parsed('git diff --stat && systemctl status agent-yard.service'), {
    kind: 'ops', tool: 'systemctl', action: 'status', target: 'agent-yard.service',
  });

  assert.deepEqual(parsed('npm run typecheck && npm test'), {
    kind: 'test', runner: 'npm', mode: 'test',
  });
  assert.deepEqual(parsed('git status --short && git diff --stat'), {
    kind: 'git', operation: 'diff', readOnly: true,
  });
});

test('merges pure exploration clauses into a de-duplicated action list', () => {
  assert.deepEqual(parsed('cd /tmp && rg foo src && cat README.md && find src -type f'), {
    kind: 'explore',
    actions: ['search', 'read', 'listFiles'],
  });
  assert.deepEqual(parsed('rg foo src && grep -n bar src'), {
    kind: 'explore',
    actions: ['search'],
  });
  assert.deepEqual(parsed('echo "preamble" && printf "%s" ok && ls src'), {
    kind: 'listFiles',
    path: 'src',
  });
});

test('accepts safe stderr redirection and read-only filter pipelines only', () => {
  assert.deepEqual(parsed('cat README.md 2>/dev/null'), {
    kind: 'read', name: 'README.md', path: 'README.md',
  });
  assert.deepEqual(parsed('cat README.md 2>&1 | head -n 20'), {
    kind: 'read', name: 'README.md', path: 'README.md',
  });
  assert.deepEqual(parsed('rg foo src | grep -v __pycache__ | sort | uniq | wc -l'), {
    kind: 'search', query: 'foo', path: 'src',
  });

  for (const command of [
    'cat a.txt > b.txt',
    'cat a.txt >> b.txt',
    'cat a.txt >| b.txt',
    'cat a.txt &> b.txt',
    "sed -i 's/a/b/g' README.md",
    "sed -f script.sed README.md",
    'find src -exec rm {} \\;',
    'find src -delete',
    'cat a.txt | python3 process.py',
    'cat a.txt && rm -rf /tmp/x',
  ]) {
    assert.equal(parseCommandSemantics(command), null, `unsafe command was classified: ${command}`);
  }

  const remoteRedirect = sshParsed('ssh fayu-dev "cat a.txt > b.txt"');
  assert.equal(remoteRedirect.inner, undefined);
  assert.equal(remoteRedirect.innerCommand, 'cat a.txt > b.txt');
  const remotePipeline = sshParsed('ssh fayu-dev "cat a.txt | python3 process.py"');
  assert.equal(remotePipeline.inner, undefined);
  assert.equal(remotePipeline.innerCommand, 'cat a.txt | python3 process.py');
});

test('keeps SSH context while conservatively degrading unknown or dangerous remote commands', () => {
  const command = 'ssh fayu-dev "cd /tmp && rm -rf build && ./custom_script.sh"';
  const value = sshParsed(command);
  assert.deepEqual(value, {
    kind: 'ssh',
    host: 'fayu-dev',
    cwd: '/tmp',
    innerCommand: 'rm -rf build && ./custom_script.sh',
  });
  assert.equal('inner' in value, false);
  assert.equal(formatCommandSemantics(value, { status: 'completed' }), 'Ran command on fayu-dev (/tmp)');
  assert.equal(formatCommandSemantics(value, { status: 'inProgress', locale: 'zh-CN' }), '在 fayu-dev 的 /tmp 正在执行命令');
  assert.doesNotMatch(formatCommandSemantics(value, { status: 'completed' }), /rm -rf|custom_script/);
  assert.doesNotMatch(formatCommandSemantics(value, { status: 'completed', locale: 'zh-CN' }), /rm -rf|custom_script/);

  assert.equal(parseCommandSemantics('ssh fayu-dev "echo ok" && rm -rf /tmp/x'), null);
});

test('formats exploration, tests, git, build and ops in English and Chinese', () => {
  const exploration = parsed('ssh fayu-dev "cd /tmp && rg foo src && cat README.md"');
  assert.equal(formatCommandSemantics(exploration, { status: 'inProgress' }), 'Searching and reading files on fayu-dev (/tmp)');
  assert.equal(formatCommandSemantics(exploration, { status: 'completed' }), 'Searched and read files on fayu-dev (/tmp)');
  assert.equal(formatCommandSemantics(exploration, { status: 'inProgress', locale: 'zh-CN' }), '在 fayu-dev 的 /tmp 正在搜索并读取文件');
  assert.equal(formatCommandSemantics(exploration, { status: 'completed', locale: 'zh-CN' }), '在 fayu-dev 的 /tmp 搜索并读取文件');

  const pytest = parsed('pytest tests/test_auth.py -q');
  assert.equal(formatCommandSemantics(pytest, { status: 'inProgress' }), 'Running pytest (test_auth.py)');
  assert.equal(formatCommandSemantics(pytest, { status: 'completed' }), 'Ran pytest (test_auth.py)');
  assert.equal(formatCommandSemantics(pytest, { status: 'completed', locale: 'zh-CN' }), '运行 pytest (test_auth.py)');

  assert.equal(formatCommandSemantics(parsed('git status --short'), { status: 'completed' }), 'Checked git status');
  assert.equal(formatCommandSemantics(parsed('git diff --stat'), { status: 'completed' }), 'Viewed git diff');
  assert.equal(formatCommandSemantics(parsed('git commit -am save'), { status: 'completed' }), 'Committed git changes');
  assert.equal(formatCommandSemantics(parsed('npm run build:host'), { status: 'completed' }), 'Built project');
  assert.equal(formatCommandSemantics(parsed('uv pip install -r requirements.txt'), { status: 'completed' }), 'Installed dependencies');
  assert.equal(formatCommandSemantics(parsed('uv sync'), { status: 'completed' }), 'Synced environment');
  assert.equal(formatCommandSemantics(parsed('nvidia-smi'), { status: 'completed' }), 'Checked GPU status');
  assert.equal(formatCommandSemantics(parsed('systemctl restart agent-yard.service'), { status: 'completed' }), 'Restarted agent-yard.service');
});

test('uses short SSH connection and fallback labels for every terminal status', () => {
  const connection = sshParsed('ssh -q -l tsk fayu-dev');
  assert.deepEqual(connection, { kind: 'ssh', user: 'tsk', host: 'fayu-dev' });
  assert.equal(formatCommandSemantics(connection, { status: 'inProgress' }), 'Connecting to tsk@fayu-dev');
  assert.equal(formatCommandSemantics(connection, { status: 'completed' }), 'Connected to tsk@fayu-dev');
  assert.equal(formatCommandSemantics(connection, { status: 'declined' }), 'Declined connection to tsk@fayu-dev');
  assert.equal(formatCommandSemantics(connection, { status: 'interrupted' }), 'Stopped connecting to tsk@fayu-dev');
  assert.equal(formatCommandSemantics(connection, { status: 'completed', locale: 'zh-CN' }), '以 tsk 连接 fayu-dev');

  const unknown = sshParsed('ssh fayu-dev "rm -rf /tmp/x"');
  assert.equal(formatCommandSemantics(unknown, { status: 'inProgress' }), 'Running command on fayu-dev');
  assert.equal(formatCommandSemantics(unknown, { status: 'completed' }), 'Ran command on fayu-dev');
  assert.equal(formatCommandSemantics(unknown, { status: 'declined' }), 'Declined command on fayu-dev');
  assert.equal(formatCommandSemantics(unknown, { status: 'interrupted' }), 'Stopped command on fayu-dev');
  assert.equal(formatCommandSemantics(unknown, { status: 'completed', locale: 'zh-CN' }), '在 fayu-dev 执行命令');
});

test('exposes only the SSH details needed by the expanded shell card', () => {
  const command = 'ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && rg -n foo src"';
  assert.deepEqual(sshCommandDetails(command), {
    host: 'fayu-dev',
    user: 'tsk',
    cwd: 'projects/datgs',
    innerCommand: 'rg -n foo src',
  });
  assert.deepEqual(sshCommandDetails('ssh fayu-dev'), { host: 'fayu-dev' });
  assert.equal(sshCommandDetails('rg -n foo src'), null);
  assert.equal(sshCommandDetails('ssh fayu-dev "rm -rf /tmp/x"')?.innerCommand, 'rm -rf /tmp/x');
});

test('maps semantic action categories for local, SSH and non-exploration commands', () => {
  const cases: Array<[string | null, string]> = [
    ['cat README.md', 'read'],
    ['rg foo src', 'search'],
    ['ls src', 'listFiles'],
    ['cat README.md && rg foo src', 'explore'],
    ['ssh fayu-dev "cat README.md && rg foo src"', 'explore'],
    ['ssh fayu-dev "pytest tests/test_auth.py"', 'command'],
    ['python3 scripts/train.py', 'command'],
    ['pytest tests/test_auth.py', 'command'],
    ['ssh fayu-dev', 'command'],
    [null, 'command'],
  ];
  for (const [command, expected] of cases) {
    assert.equal(semanticActionCategory(command == null ? null : parsed(command)), expected, command ?? 'null');
  }
});

test('gives parsed SSH exploration the right activity labels and icons', () => {
  const command = 'ssh fayu-dev "cd projects/research_platform/research_backend && rg -n foo app && head -n 20 README.md"';
  const commandItem = item('ssh-explore', {
    command,
    commandActions: [],
    status: 'completed',
  });
  const activity = activityForItem(commandItem, { running: false, completed: true });
  assert.equal(activity?.label, 'Searched and read files on fayu-dev (projects/research_platform/research_backend)');
  assert.deepEqual(activity?.icons, { original: 'searchFiles', alternate: 'search' });
  assert.equal(activityForItem(commandItem, { running: false, completed: true }, 'zh-CN')?.label,
    '在 fayu-dev 的 projects/research_platform/research_backend 搜索并读取文件');

  const readOnly = item('ssh-read', {
    command: 'ssh fayu-dev "cat README.md"',
    commandActions: [],
    status: 'completed',
  });
  assert.deepEqual(activityIconsForItem(readOnly), { original: 'readFile', alternate: 'reading' });
  const listed = item('ssh-list', {
    command: 'ssh fayu-dev "ls src"',
    commandActions: [],
    status: 'completed',
  });
  assert.deepEqual(activityIconsForItem(listed), { original: 'listFiles', alternate: 'code-searching' });
});

test('commandSummary wins over command actions and only appends an absent SSH host', () => {
  const command = 'ssh fayu-dev "cd /tmp && rg foo src"';
  const withSummary = item('summary', {
    command,
    commandActions: [{ type: 'read', name: 'wrong.txt', path: 'wrong.txt' }],
    commandSummary: ' Inspect AI4SS prompt structure and tool usage ',
    status: 'completed',
  });
  const completed = activityForItem(withSummary, { running: false, completed: true });
  assert.equal(completed?.label, 'Inspect AI4SS prompt structure and tool usage · fayu-dev');
  assert.equal(completed?.labelPriority, 'immediate');
  assert.equal(completed?.active, false);
  // Explicit non-unknown commandActions still govern icons, while commandSummary governs label.
  assert.deepEqual(completed?.icons, { original: 'readFile', alternate: 'reading' });

  const alreadyNamed = item('summary-host', {
    command,
    commandActions: [],
    commandSummary: 'Inspect AI4SS prompt structure on fayu-dev',
    status: 'inProgress',
  });
  const running = activityForItem(alreadyNamed, { running: true, completed: false });
  assert.equal(running?.label, 'Inspect AI4SS prompt structure on fayu-dev');
  assert.equal(running?.active, true);
  assert.deepEqual(running?.icons, { original: 'searchFiles', alternate: 'search' });
  assert.doesNotMatch(running?.label ?? '', /fayu-dev.*fayu-dev/);
});

test('never leaks raw inner commands into activity labels or falls back to long command titles', () => {
  const remote = item('dangerous-ssh', {
    command: 'ssh fayu-dev "cd /tmp && rm -rf build && ./custom_script.sh"',
    commandActions: [{ type: 'unknown', command: 'ssh fayu-dev' }],
    status: 'completed',
  });
  const activity = activityForItem(remote, { running: false, completed: true });
  assert.equal(activity?.label, 'Ran command on fayu-dev (/tmp)');
  assert.doesNotMatch(activity?.label ?? '', /rm -rf|custom_script|cd \/tmp/);

  const local = item('unknown-local', {
    command: 'cat a.txt && rm -rf /tmp/x',
    commandActions: [],
    status: 'completed',
  });
  assert.equal(activityForItem(local, { running: false, completed: true })?.label, 'Ran command');
  assert.doesNotMatch(activityForItem(local, { running: false, completed: true })?.label ?? '', /cat a.txt|rm -rf/);
});

test('malformed quotes and unsupported commands return null without throwing', () => {
  for (const command of [
    `ssh fayu-dev "echo 'unterminated`,
    'python -c "unterminated',
    'not-a-known-command --flag',
    'ssh -p fayu-dev',
    '   ',
  ]) {
    let value: ParsedCommand | null | undefined;
    assert.doesNotThrow(() => {
      value = parseCommandSemantics(command);
    }, command);
    assert.equal(value, null, command);
  }

  const longCommand = `ssh fayu-dev "cd /tmp && ${'rg foo src && '.repeat(80)}head -n 1 README.md"`;
  assert.doesNotThrow(() => parseCommandSemantics(longCommand));
});
