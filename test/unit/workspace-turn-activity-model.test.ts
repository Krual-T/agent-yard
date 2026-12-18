import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AppServerItem, AppServerTurn } from '@agent-yard/protocol';
import type { WorkspaceTurn } from '@agent-yard/agent-core';
import {
  activityElapsedMs, activityLabel, formatActivityDuration, groupImageViews, imageViewCount, imageViewPaths,
  isImageView, isPythonExecution, pythonExecutionLabel, turnWorkStartedAtMs, userInputQuestions,
  workedForElapsedMs, workingActivityLabel, workingElapsedMs,
} from '../../packages/web-ui/src/features/tools/turn-activity-model.ts';

const item = (id: string, type: string, fields: Record<string, unknown> = {}): AppServerItem => ({ id, type, ...fields });
const turn = (fields: Partial<WorkspaceTurn>): WorkspaceTurn => ({ id: 'turn', status: 'completed', items: [], ...fields });

test('activity duration formatting matches F9dY.C', () => {
  assert.equal(formatActivityDuration(0), '0s');
  assert.equal(formatActivityDuration(999), '0s');
  assert.equal(formatActivityDuration(1_000), '1s');
  assert.equal(formatActivityDuration(59_000), '59s');
  assert.equal(formatActivityDuration(60_000), '1m');
  assert.equal(formatActivityDuration(65_000), '1m 5s');
  assert.equal(formatActivityDuration(3_600_000), '1h');
  assert.equal(formatActivityDuration(3_665_000), '1h 1m 5s');
  assert.equal(formatActivityDuration(90_061_000), '1d 1h 1m 1s');
});

test('activity and working labels match XSEO', () => {
  assert.equal(activityLabel(turn({ status: 'completed', durationMs: 159_000 })), 'Worked for 2m 39s');
  assert.equal(activityLabel(turn({ status: 'completed', durationMs: 0 })), 'Worked for 0s');
  assert.equal(activityLabel(turn({ status: 'completed' })), 'Worked');
  assert.equal(activityLabel(turn({ status: 'interrupted', durationMs: 5_000 })), 'Activity');
  assert.equal(activityLabel(turn({ status: 'cancelled' as AppServerTurn['status'], durationMs: 5_000 })), 'Activity');
  assert.equal(activityLabel(turn({ status: 'interrupted', durationMs: 5_000, interruptedByThisClient: true })), 'You stopped after 5s');
  assert.equal(activityLabel(turn({ status: 'interrupted', interruptedByThisClient: true })), 'You stopped');
  assert.equal(activityLabel(turn({ status: 'completed', startedAt: 100, completedAt: 102 })), 'Worked for 2s');
  assert.equal(workingActivityLabel(999), 'Working');
  assert.equal(workingActivityLabel(1_000), 'Working for 1s');
  assert.equal(workingActivityLabel(65_000), 'Working for 1m 5s');
  assert.equal(workingActivityLabel(null), 'Working');
  assert.equal(activityElapsedMs(turn({ startedAt: 100 }), 104_000), 4_000);
});

test('worked-for timing follows the original live start and final-assistant stop', () => {
  assert.equal(turnWorkStartedAtMs({ startedAt: 100 }), 100_000);
  assert.equal(turnWorkStartedAtMs({ firstTurnWorkItemStartedAtMs: 100_250 }), 100_250);
  assert.equal(workedForElapsedMs({ startedAt: 100, finalAssistantStartedAtMs: 165_000, durationMs: 71_599 }), 65_000);
  assert.equal(workedForElapsedMs({ firstTurnWorkItemStartedAtMs: 100_250, finalAssistantStartedAtMs: 165_000 }), 64_750);
  assert.equal(workedForElapsedMs({ startedAt: 100, durationMs: 71_599 }), 71_599);
  assert.equal(workingElapsedMs(turn({ status: 'inProgress', startedAt: 100 }), 104_000), 4_000);
  assert.equal(workingElapsedMs(turn({ status: 'inProgress', firstTurnWorkItemStartedAtMs: 100_250 }), 104_000), 3_750);
  assert.equal(workingElapsedMs(turn({ status: 'inProgress' }), 104_000), null);
});

test('image views in one user slice merge into one gallery and reset on the next bubble', () => {
  const first = item('i1', 'imageView', { path: '/tmp/a.png' });
  const second = item('i2', 'image-view', { imagePaths: ['/tmp/b.png', '/tmp/c.png'], imageCount: 2 });
  const grouped = groupImageViews([first, item('cmd', 'commandExecution'), second]);
  assert.equal(grouped.length, 2);
  assert.equal(isImageView(grouped[0]!), true);
  assert.equal(imageViewCount(grouped[0]!), 3);
  assert.deepEqual(imageViewPaths(grouped[0]!), ['/tmp/a.png', '/tmp/b.png', '/tmp/c.png']);
  assert.equal(grouped[1]?.id, 'cmd');

  const nextSlice = groupImageViews([first, item('p', 'userMessage'), item('i3', 'imageView', { path: '/tmp/d.png' })]);
  assert.deepEqual(nextSlice.map(entry => entry.id), ['i1', 'p', 'i3']);
  assert.equal(imageViewCount(nextSlice[0]!), 1);
  assert.equal(imageViewCount(nextSlice[2]!), 1);
});

test('python execution labels and questions follow the original webview copy', () => {
  const python = item('py', 'chatgpt-python-execution', { status: 'running', code: 'print(1)', output: [{ text: '1' }] });
  assert.equal(isPythonExecution(python), true);
  assert.equal(pythonExecutionLabel(python), 'Analyzing');
  assert.equal(pythonExecutionLabel(item('py', 'pythonExecution', { status: 'completed' })), 'Analyzed');
  assert.equal(pythonExecutionLabel(item('py', 'pythonExecution', { status: 'error' })), 'Analysis errored');
  assert.equal(pythonExecutionLabel(item('py', 'pythonExecution', { status: 'cancelled' })), 'Analysis paused');

  assert.deepEqual(userInputQuestions(item('u', 'userInputResponse', {
    questionsAndAnswers: [{ id: 'q1', question: 'Continue?', answers: ['Yes'] }, { id: 'q2', question: 'Which?', answer: null }],
  })), [
    { id: 'q1', question: 'Continue?', answers: ['Yes'] },
    { id: 'q2', question: 'Which?', answers: [] },
  ]);
  assert.deepEqual(userInputQuestions(item('u', 'userInputResponse', {
    questions: [{ id: 'q1', question: 'Continue?' }],
    answers: { q1: { answers: ['No', 'Later'] } },
  })), [{ id: 'q1', question: 'Continue?', answers: ['No', 'Later'] }]);
});
