import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem } from '@agent-yard/protocol';
import {
  activityForItem, activityIconsForItem, buildTurnTranscriptRows, classifyShellCommand, formatCommandSemantics,
  parseCommandSemantics, unwrapCommandWrapper, type ParsedCommand,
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
    innerCommand: 'python train.py',
  });
  assert.deepEqual(parsed('ssh -p 2222 -i ~/.ssh/id_ed25519 -o StrictHostKeyChecking=no -J jump -l tsk fayu-dev "python3 -u app.py"'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev',
    inner: { kind: 'python', mode: 'script', script: 'app.py' },
    innerCommand: 'python3 -u app.py',
  });
  assert.deepEqual(parsed('ssh -q -l tsk fayu-dev'), { kind: 'ssh', user: 'tsk', host: 'fayu-dev' });
});

test('unwraps Codex shell wrappers (/bin/bash -lc, zsh -lc) and leading env/cd', () => {
  assert.deepEqual(parsed(`/bin/bash -lc "ssh tsk@fayu-dev 'cd /home/tsk/projects/datgs && python3 train.py'"`), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', cwd: 'projects/datgs',
    inner: { kind: 'python', mode: 'script', script: 'train.py' },
    innerCommand: 'python3 train.py',
  });
  assert.deepEqual(parsed(`/bin/zsh -lc 'CUDA_VISIBLE_DEVICES=0 python3 scripts/train.py --epochs 10'`), {
    kind: 'python', mode: 'script', script: 'scripts/train.py',
  });
  assert.deepEqual(parsed(`/bin/bash -lc 'cd /home/tsk/projects/datgs && uv run python -m pytest'`), {
    kind: 'test', runner: 'pytest', mode: 'test',
  });
});

test('parses recursive ssh search, read and list commands with quoted arguments', () => {
  assert.deepEqual(parsed('ssh tsk@fayu-dev "cd ~/projects/datgs && rg -n \'foo bar\' src"'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', cwd: 'projects/datgs',
    inner: { kind: 'search', query: 'foo bar', path: 'src' },
    innerCommand: 'rg -n foo bar src',
  });
  assert.deepEqual(parsed("ssh -l tsk fayu-dev 'cat \"README.md\"'"), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', inner: { kind: 'read', name: 'README.md', path: 'README.md' },
    innerCommand: 'cat README.md',
  });
  assert.deepEqual(parsed('ssh fayu-dev "ls -la src"'), {
    kind: 'ssh', host: 'fayu-dev', inner: { kind: 'listFiles', path: 'src' },
    innerCommand: 'ls -la src',
  });
  assert.deepEqual(parsed(`ssh fayu-dev 'cd "/home/tsk/projects/a b" && python "train data.py"'`), {
    kind: 'ssh', host: 'fayu-dev', cwd: 'projects/a b',
    inner: { kind: 'python', mode: 'script', script: 'train data.py' },
    innerCommand: 'python train data.py',
  });
  assert.deepEqual(parsed('ssh fayu-dev "cd ~/projects; grep -n \'foo bar\' src"'), {
    kind: 'ssh', host: 'fayu-dev', cwd: 'projects',
    inner: { kind: 'search', query: 'foo bar', path: 'src' },
    innerCommand: 'grep -n foo bar src',
  });
  assert.deepEqual(parsed('ssh tsk@fayu-dev git status -s'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev',
    inner: { kind: 'git', operation: 'status', readOnly: true },
    innerCommand: 'git status -s',
  });
  assert.deepEqual(parsed('ssh tsk@fayu-dev "cd ~/projects/datgs && ls && git status"'), {
    kind: 'ssh', user: 'tsk', host: 'fayu-dev', cwd: 'projects/datgs',
    inner: { kind: 'git', operation: 'status', readOnly: true },
    innerCommand: 'ls && git status',
  });
  assert.deepEqual(parsed('ssh fayu-dev "echo $HOME"'), {
    kind: 'ssh', host: 'fayu-dev', innerCommand: 'echo $HOME',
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
  assert.deepEqual(parsed('uv run python -m pytest'), { kind: 'test', runner: 'pytest', mode: 'test' });
  assert.deepEqual(parsed('conda run -n data python -c "print(1); print(2)"'), {
    kind: 'python', mode: 'inline', code: 'print(1); print(2)', environment: 'data',
  });
  assert.deepEqual(parsed('python'), { kind: 'python', mode: 'repl' });
});

test('recognizes safe read, search and list commands while rejecting edits and pipelines', () => {
  assert.deepEqual(parsed('head -n 20 README.md'), { kind: 'read', name: 'README.md', path: 'README.md' });
  assert.deepEqual(parsed('tail -n 20 logs/app.log'), { kind: 'read', name: 'app.log', path: 'logs/app.log' });
  assert.deepEqual(parsed("sed -n '1,10p' README.md"), { kind: 'read', name: 'README.md', path: 'README.md' });
  assert.deepEqual(parsed("sed -n -e '1,10p' README.md"), { kind: 'read', name: 'README.md', path: 'README.md' });
  assert.deepEqual(parsed('grep -n foo src'), { kind: 'search', query: 'foo', path: 'src' });
  assert.deepEqual(parsed('rg -e foo src'), { kind: 'search', query: 'foo', path: 'src' });
  assert.deepEqual(parsed('find /tmp -type f'), { kind: 'listFiles', path: '/tmp' });

  // Must NOT misclassify in-place edits, redirections, or compound pipelines.
  assert.equal(parseCommandSemantics("sed -i 's/a/b/g' README.md"), null);
  assert.equal(parseCommandSemantics('cat a.txt | python3 process.py'), null);
  assert.equal(parseCommandSemantics('cat a.txt > b.txt'), null);
  assert.equal(parseCommandSemantics('cat a.txt && rm -rf /tmp/x'), null);
  assert.equal(parseCommandSemantics('ssh fayu-dev "echo ok" && rm -rf /tmp/x'), null);
});

test('formats command semantics in English and Chinese while preserving ssh user', () => {
  const command = parsed('ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && python train.py"');
  assert.equal(formatCommandSemantics(command, { status: 'inProgress' }), 'Running Python script train.py on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(command, { status: 'completed' }), 'Ran Python script train.py on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(command, { status: 'interrupted' }), 'Stopped Python script train.py on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(command, { status: 'completed', locale: 'zh-CN' }), '以 tsk 在 fayu-dev 的 projects/datgs 运行 Python 脚本 train.py');
  assert.equal(formatCommandSemantics(parsed('ssh tsk@fayu-dev git status -s'), { locale: 'zh-CN' }), '以 tsk 在 fayu-dev 查看 git 状态');
  assert.equal(formatCommandSemantics(parsed('ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && rg foo ."'), { locale: 'zh-CN' }), '以 tsk 在 fayu-dev 的 projects/datgs 搜索 foo');
  assert.equal(formatCommandSemantics(parsed('ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && rg foo ."'), { locale: 'en' }), 'Searched for foo on tsk@fayu-dev (projects/datgs)');
  assert.equal(formatCommandSemantics(parsed("ssh tsk@fayu-dev 'cat README.md'"), { locale: 'en' }), 'Read README.md on tsk@fayu-dev');
  assert.equal(formatCommandSemantics(parsed('ssh -l tsk fayu-dev'), { locale: 'zh-CN' }), '以 tsk 连接 fayu-dev');
  assert.equal(formatCommandSemantics(parsed('python -m pytest'), { locale: 'en' }), 'Ran pytest');
  assert.equal(formatCommandSemantics(parsed('python -c "print(1)"'), { locale: 'zh-CN' }), '运行 Python 内联脚本');
});

test('returns null for malformed or unsupported commands without throwing', () => {
  assert.equal(parseCommandSemantics('ssh fayu-dev "echo \'unterminated'), null);
  assert.equal(parseCommandSemantics('python -c "unterminated'), null);
  assert.equal(parseCommandSemantics('not-a-known-command --flag'), null);
});

test('integrates semantic command labels, live status, locale propagation and icons into activity status', () => {
  const command = '/bin/bash -lc \'ssh tsk@fayu-dev "cd /tmp && rg foo src"\'';
  const commandItem = item('ssh', {
    type: 'commandExecution', command, status: 'completed', commandActions: [{ type: 'unknown', command }],
  });
  const activity = activityForItem(commandItem, { running: false, completed: true });
  assert.equal(activity?.label, 'Searched for foo on tsk@fayu-dev (/tmp)');
  assert.deepEqual(activity?.icons, { original: 'searchFiles', alternate: 'search' });
  assert.equal(activityForItem(commandItem, { running: false, completed: true }, 'zh-CN')?.label, '以 tsk 在 fayu-dev 的 /tmp 搜索 foo');

  // Live streaming item with undefined status must use state.running instead of completed wording.
  const streamingPython = item('py-live', {
    type: 'commandExecution', command: '/bin/bash -lc "python3 train.py"', commandActions: [],
  });
  assert.equal(activityForItem(streamingPython, { running: true, completed: false })?.label, 'Running Python script train.py');
  assert.equal(activityForItem(streamingPython, { running: true, completed: false }, 'zh-CN')?.label, '正在运行 Python 脚本 train.py');

  // Multi-action commands must not be collapsed into one semantic label.
  const multiAction = item('multi', {
    type: 'commandExecution', command: 'cat a.txt && rg foo src', status: 'completed',
    commandActions: [{ type: 'read', name: 'a.txt', path: 'a.txt' }, { type: 'search', query: 'foo', path: 'src' }],
  });
  assert.equal(activityForItem(multiAction, { running: false, completed: true })?.label, 'Ran command');

  // buildTurnTranscriptRows propagates locale into row.activity.
  const rows = buildTurnTranscriptRows([streamingPython], { streaming: true, locale: 'zh-CN' });
  assert.equal(rows[0]?.activity?.label, '正在运行 Python 脚本 train.py');
  assert.deepEqual(activityIconsForItem(commandItem), { original: 'searchFiles', alternate: 'search' });
});

test('keeps parsed command types structurally usable by callers', () => {
  const command: ParsedCommand = parsed('python3 script.py');
  assert.equal(command.kind, 'python');
});

test('unwraps rspill wrappers and derives semantic icons for read, search, list, skill and ssh curl commands', () => {
  const sshRead = 'ssh tsk@fayu-dev "cd /home/tsk/projects/datgs && cat README.md"';
  const b64SshRead = Buffer.from(sshRead, 'utf8').toString('base64');
  const wrappedB64 = `rspill run --b64 ${b64SshRead} --host agy`;
  assert.equal(unwrapCommandWrapper(wrappedB64), sshRead);
  assert.deepEqual(activityIconsForItem(item('rspill-ssh-read', {
    command: wrappedB64, commandSummary: 'Read README', status: 'completed', commandActions: [{ type: 'unknown', command: wrappedB64 }],
  })), { original: 'readFile', alternate: 'reading' });

  const localSearch = 'rg -n foo src/';
  const wrappedDashC = `rspill run -c "${localSearch}" --host claude`;
  assert.equal(unwrapCommandWrapper(wrappedDashC), localSearch);
  assert.deepEqual(classifyShellCommand(wrappedDashC)[0]?.type, 'search');
  assert.deepEqual(activityIconsForItem(item('rspill-search', {
    command: wrappedDashC, status: 'completed', commandActions: [{ type: 'unknown', command: wrappedDashC }],
  })), { original: 'searchFiles', alternate: 'search' });

  const wrappedPassthrough = 'rspill run --host codex -- ls -la src';
  assert.equal(unwrapCommandWrapper(wrappedPassthrough), 'ls -la src');
  assert.deepEqual(activityIconsForItem(item('rspill-list', {
    command: wrappedPassthrough, status: 'completed',
  })), { original: 'listFiles', alternate: 'code-searching' });

  // Multi-action exploration commands (including mixed unknown+read like `cd && cat`) resolve exploration icons.
  assert.deepEqual(activityIconsForItem(item('multi-read', {
    command: 'cat a.ts && cat b.ts', status: 'completed',
    commandActions: [{ type: 'read', name: 'a.ts', path: 'a.ts' }, { type: 'read', name: 'b.ts', path: 'b.ts' }],
  })), { original: 'readFile', alternate: 'reading' });
  assert.deepEqual(activityIconsForItem(item('mixed-unknown-read', {
    command: 'cd /repo && cat a.ts', status: 'completed',
    commandActions: [{ type: 'unknown', command: 'cd /repo' }, { type: 'read', name: 'a.ts', path: 'a.ts' }],
  })), { original: 'readFile', alternate: 'reading' });
  assert.deepEqual(activityIconsForItem(item('multi-unknown-ssh', {
    command: sshRead, status: 'completed',
    commandActions: [{ type: 'unknown', command: 'ssh' }, { type: 'unknown', command: 'cat README.md' }],
  })), { original: 'readFile', alternate: 'reading' });
  assert.equal(activityForItem(item('multi-unknown-ssh', {
    command: sshRead, status: 'completed',
    commandActions: [{ type: 'unknown', command: 'ssh' }, { type: 'unknown', command: 'cat README.md' }],
  }), { running: false, completed: true })?.label, 'Read README.md on tsk@fayu-dev (projects/datgs)');

  // Compound list-only explore uses listFiles icon instead of readFile.
  assert.deepEqual(activityIconsForItem(item('explore-list', {
    command: 'ls src && ls test', status: 'completed',
  })), { original: 'listFiles', alternate: 'code-searching' });

  // Semantic read of SKILL.md resolves skill/internal-knowledge glyphs.
  assert.deepEqual(activityIconsForItem(item('semantic-skill', {
    command: 'bash -lc "cat .agents/skills/review/SKILL.md"', cwd: '/repo', status: 'completed',
  })), { original: 'readSkill', alternate: 'reading' });
  assert.deepEqual(activityIconsForItem(item('semantic-internal-skill', {
    command: 'bash -lc "cat /home/u/.codex/skills/.system/internal-knowledge/SKILL.md"', status: 'completed',
  })), { original: 'readInternalKnowledge', alternate: 'internal-knowledge' });

  // SSH-wrapped external curl GET resolves searchWeb icon, while destructive compounds stay runCommand.
  assert.deepEqual(activityIconsForItem(item('ssh-curl', {
    command: 'ssh fayu-dev "curl -s https://example.com/docs"', status: 'completed',
  })), { original: 'searchWeb', alternate: 'web-search' });
  assert.deepEqual(activityIconsForItem(item('unsafe-compound', {
    command: 'cat a.ts && rm -rf /tmp/x', status: 'completed',
  })), { original: 'runCommand', alternate: 'code-thinking' });
});
