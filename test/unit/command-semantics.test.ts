import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  activityForItem, activityIconsForItem, formatCommandSemantics, parseCommandSemantics,
  type ParsedCommand,
} from '@agent-yard/agent-core';

const item = (id: string, fields: Record<string, unknown>): AppServerItem => ({
  id, type: typeof fields.type === 'string' ? fields.type : 'commandExecution', ...fields,
});

function parsed(command: string) {
  const value = parseCommandSemantics(command);
  assert.ok(value);
  return value;
}

test('parses ssh targets, options, cwd and recursive python commands', () => {
  assert.deepEqual(parsed('ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && python train.py"'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', cwd: 'projects/datgs',
    inner: { kind: 'python', mode: 'script', script: 'train.py' },
  });
  assert.deepEqual(parsed('ssh -p 2222 -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no -J jump -l tsk fayu-dev "python3 -u app.py"'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev',
    inner: { kind: 'python', mode: 'script', script: 'app.py' },
  });
  assert.deepEqual(parsed('ssh -q -l tsk fayu-dev'), { kind: 'ssh', user: 'tsk', host: 'fayu-dev' });
});

test('parses recursive ssh search, read and list commands with quoted arguments', () => {
  assert.deepEqual(parsed('ssh tsk@fayu-dev "cd ~/projects/datgs && rg -n \'foo bar\' src"'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', cwd: 'projects/datgs',
    inner: { kind: 'search', query: 'foo bar', path: 'src' },
  });
  assert.deepEqual(parsed("ssh -l tsk fayu-dev 'cat \"README.md\"'"), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', inner: { kind: 'read', name: 'README.md', path: 'README.md' },
  });
  assert.deepEqual(parsed('ssh fayu-dev "ls -la src"'), {
    kind: 'ssh', host: 'fayu-dev', inner: { kind: 'listFiles', path: 'src' },
  });
  assert.deepEqual(parsed('ssh fayu-dev cd "/home/tsk/projects/a b" && python "train data.py"'), {
    kind: 'ssh', host: 'fayu-dev', cwd: 'projects/a b',
    inner: { kind: 'python', mode: 'script', script: 'train data.py' },
  });
  assert.deepEqual(parsed('ssh fayu-dev "cd ~/projects; grep -n \'foo bar\' src"'), {
    kind: 'ssh', host: 'fayu-dev', cwd: 'projects',
    inner: { kind: 'search', query: 'foo bar', path: 'src' },
  });
  assert.deepEqual(parsed('ssh tsk@fayu-dev git status -s'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', rawInner: 'git status -s',
  });
});

test('parses python scripts, modules, inline code and repl commands', () => {
  assert.deepEqual(parsed('python3 script.py'), { kind: 'python', mode: 'script', script: 'script.py' });
  assert.deepEqual(parsed('.venv/bin/python -u scripts/train.py'), {
    kind: 'python', mode: 'script', script: 'scripts/train.py',
  });
  assert.deepEqual(parsed('/usr/bin/python3 -W default script.py'), {
    kind: 'python', mode: 'script', script: 'script.py',
  });
  assert.deepEqual(parsed('python3.11 script.py'), { kind: 'python', mode: 'script', script: 'script.py' });
  assert.deepEqual(parsed('uv run python -m pytest'), { kind: 'python', mode: 'module', module: 'pytest' });
  assert.deepEqual(parsed('conda run -n data python -c "print(1); print(2)"'), {
    kind: 'python', mode: 'inline', code: 'print(1); print(2)', environment: 'data',
  });
  assert.deepEqual(parsed('python'), { kind: 'python', mode: 'repl' });
});

test('recognizes the basic read, search and list command families', () => {
  assert.deepEqual(parsed('head -n 20 README.md'), { kind: 'read', name: 'README.md', path: 'README.md' });
  assert.deepEqual(parsed('tail -n 20 logs/app.log'), { kind: 'read', name: 'app.log', path: 'logs/app.log' });
  assert.deepEqual(parsed("sed -n '1,10p' README.md"), { kind: 'read', name: 'README.md', path: 'README.md' });
  assert.deepEqual(parsed('grep -n foo src'), { kind: 'search', query: 'foo', path: 'src' });
  assert.deepEqual(parsed('find /tmp -type f'), { kind: 'listFiles', path: '/tmp' });
});

test('formats command semantics in English and Chinese with status wording', () => {
  const command = parsed('ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && python train.py"');
  assert.equal(formatCommandSemantics(command, { status: 'inProgress' }), 'Running Python script train.py on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(command, { status: 'completed' }), 'Ran Python script train.py on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(command, { status: 'interrupted' }), 'Stopped Python script train.py on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(command, { status: 'completed', locale: 'zh-CN' }), '以 tsk 在 fayu-dev 的 projects/datgs 运行 Python 脚本 train.py');
  assert.equal(formatCommandSemantics(parsed('ssh tsk@fayu-dev git status -s'), { locale: 'zh-CN' }), '以 tsk 在 fayu-dev 执行 git status -s');
  assert.equal(formatCommandSemantics(parsed('ssh fayu-dev "cd /home/tsk/projects/datgs && rg foo ."'), { locale: 'zh-CN' }), '在 fayu-dev 的 projects/datgs 搜索 foo');
  assert.equal(formatCommandSemantics(parsed('ssh -l tsk fayu-dev'), { locale: 'zh-CN' }), '以 tsk 连接 fayu-dev');
  assert.equal(formatCommandSemantics(parsed('python -m pytest'), { locale: 'en' }), 'Ran Python module pytest');
  assert.equal(formatCommandSemantics(parsed('python -c "print(1)"'), { locale: 'zh-CN' }), '运行 Python 内联脚本');
});

test('returns null for malformed or unsupported commands without throwing', () => {
  assert.equal(parseCommandSemantics('ssh fayu-dev "echo \'unterminated'), null);
  assert.equal(parseCommandSemantics('python -c "unterminated'), null);
  assert.equal(parseCommandSemantics('git status -s'), null);
});

test('integrates semantic command labels and nested command icons into activity status', () => {
  const command = 'ssh fayu-dev "cd /tmp && rg foo src"';
  const commandItem = item('ssh', {
    type: 'commandExecution', command, status: 'completed', commandActions: [{ type: 'unknown', command }],
  });
  const activity = activityForItem(commandItem, { running: false, completed: true });
  assert.equal(activity?.label, 'Searched for foo on fayu-dev (/tmp)');
  assert.deepEqual(activity?.icons, { original: 'searchFiles', alternate: 'search' });
  assert.equal(activityForItem(commandItem, { running: false, completed: true }, 'zh-CN')?.label, '在 fayu-dev 的 /tmp 搜索 foo');

  const pythonCommand = 'python3 train.py';
  const pythonItem = item('python', {
    type: 'commandExecution', command: pythonCommand, status: 'inProgress', commandActions: [],
  });
  assert.equal(activityForItem(pythonItem, { running: true, completed: false })?.label, 'Running Python script train.py');
  assert.deepEqual(activityIconsForItem(commandItem), { original: 'searchFiles', alternate: 'search' });
});

test('keeps parsed command types structurally usable by callers', () => {
  const command: ParsedCommand = parsed('python3 script.py');
  assert.equal(command.kind, 'python');
});
