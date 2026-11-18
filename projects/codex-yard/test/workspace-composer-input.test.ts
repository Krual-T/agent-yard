import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attachedPrompt, composerInput } from '../src/workspace/composer-input.ts';

test('the composer only adds paths and native localImage input for staged attachments', () => {
  const attachments = [
    { name: 'same.txt', path: '/stage/a/same.txt', image: false },
    { name: 'same.txt', path: '/stage/b/same.txt', image: false },
    { name: 'preview.png', path: '/stage/c/preview.png', image: true },
  ];
  const request = 'Review these files.\nKeep my second line.';
  const [text, ...images] = composerInput(request, attachments);
  assert.deepEqual(images, [{ type: 'localImage', path: attachments[2]!.path }]);
  assert.deepEqual(attachedPrompt(text!.text), { text: request, attachments });
  assert.deepEqual(composerInput(request), [{ type: 'text', text: request, text_elements: [] }]);
});

test('incomplete markup and a misleading attachment name remain literal text', () => {
  const [text] = composerInput('', [{ name: 'chart.png', path: '/path/data.csv', image: true }]);
  assert.deepEqual(attachedPrompt(text!.text), { text: text!.text, attachments: [] });
  const literal = '\n# Files mentioned by the user:\n\n## a.txt: /a.txt';
  assert.deepEqual(attachedPrompt(literal), { text: literal, attachments: [] });
});
