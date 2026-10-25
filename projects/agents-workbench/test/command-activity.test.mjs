import test from 'node:test';
import assert from 'node:assert/strict';
import { shellCommand, commandExecutionState } from '../public/command-activity.mjs';
import { shellOutputText, shellOutputSegments } from '../public/shell-output.mjs';

test('shell commands unwrap native wrappers without executing quoted text', () => {
  assert.equal(shellCommand('/bin/bash -lc "printf \\\"你好\\\""'), 'printf "你好"');
  assert.equal(shellCommand("/bin/zsh -lc 'npm test\npwd'"), 'npm test\npwd');
  assert.equal(shellCommand("bash -lc 'printf '\"'\"'quoted'\"'\"''"), "printf 'quoted'");
  assert.equal(shellCommand('$ node scripts/check.mjs'), 'node scripts/check.mjs');
  assert.equal(shellCommand('  printf "$(secret)"  '), 'printf "$(secret)"');
});

test('interruption stops unfinished commands, completed results keep their own status, and terminals remain running after a turn', () => {
  const pending = { status: 'inProgress' };
  assert.deepEqual(commandExecutionState(pending, 'inProgress'), { pending: true, stopped: false, declined: false, background: false, backgroundFinished: false });
  assert.equal(commandExecutionState(pending, 'interrupted').stopped, true);
  assert.equal(commandExecutionState(pending, 'completed').background, true);
  assert.equal(commandExecutionState({ ...pending, _complete: true }, 'interrupted').stopped, true, 'snapshot completion markers cannot turn a stopped command into success');
  assert.equal(commandExecutionState({ ...pending, _complete: true }, 'completed').background, true, 'unfinished background processes retain their native execution status');
  const completed = commandExecutionState({ status: 'completed', exitCode: 0 }, 'interrupted');
  assert.equal(completed.stopped, false); assert.equal(completed.pending, false);
  assert.equal(commandExecutionState({ status: 'completed', processId: '42' }, 'completed').backgroundFinished, true);
  assert.equal(commandExecutionState({ status: 'declined' }, 'inProgress').declined, true);
});

test('terminal progress overwrites prior columns, respects line clearing, and applies backspaces without erasing normal words', () => {
  assert.equal(shellOutputText('plain output\n你好'), 'plain output\n你好');
  assert.equal(shellOutputText('123456\rOK\nabc\b\bd\n'), 'OK3456\nad\n');
  assert.equal(shellOutputText('long line\r\x1b[2Kdone\n'), '\x1b[2Kdone\n');
  assert.equal(shellOutputText('CRLF\r\nnext\r\n'), 'CRLF\nnext\n');
});

test('ANSI colors and decorations are data, while terminal controls and HTML stay out of executable markup', () => {
  assert.deepEqual(shellOutputSegments('\x1b[1;32mPASS\x1b[0m <script>literal</script>'), [
    { content: 'PASS', fg: 'ansi-green', bg: null, decoration: 'bold' },
    { content: ' <script>literal</script>', fg: null, bg: null, decoration: null },
  ]);
  assert.equal(shellOutputSegments('\x1b[?25ltext\x1b[?25h')[0].content, 'text');
});
