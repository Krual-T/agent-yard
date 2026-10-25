import test from 'node:test';
import assert from 'node:assert/strict';
import { marked, Marked, Tokenizer, Renderer } from 'marked';
import { createUserMarkdown, userMessageHtml } from '../public/user-markdown.mjs';

function render(text) {
  const parser = createUserMarkdown(Marked, Tokenizer);
  const options = { ...parser.defaults, renderer: Object.assign(new Renderer(), { html: userMessageHtml }) };
  const tokens = parser.lexer(text.replaceAll('](codex-text-link://', ']('), options);
  return { tokens, html: parser.parser(tokens, options) };
}

test('user prose parses emphasis, lists and code without changing assistant Markdown', () => {
  const text = '首行\n下一行\n\n第二段 **重点** 和 `code`\n\n7. 第七项\n8. 第八项\n\n```js\nconst x = 1;\n```';
  const { html } = render(text);
  assert.match(html, /首行\n下一行/);
  assert.match(html, /<strong>重点<\/strong>/);
  assert.match(html, /<ol start="7">/);
  assert.match(html, /<pre><code class="language-js">const x = 1;/);
  assert.match(marked.parse('![原图](https://example.com/image.png)'), /<img /);
});

test('inline and reference images retain the exclamation and linked alt text without loading media', () => {
  const { html } = render('![**说明**](https://example.com/image.png)\n\n![本地][pic]\n\n[pic]: /project/image.png');
  assert.doesNotMatch(html, /<img\b/);
  assert.match(html, /!<a href="https:\/\/example.com\/image.png"><strong>说明<\/strong><\/a>/);
  assert.match(html, /!<a href="\/project\/image.png">本地<\/a>/);
});

test('composer file links retain spaces, escaped punctuation, formatted labels and normal title links', () => {
  const { html } = render('[**源文件**](my folder/file\\(1\\).md) 和 [网页](https://example.com "标题")');
  assert.match(html, /href="my%20folder\/file\(1\).md"><strong>源文件<\/strong>/);
  assert.match(html, /href="https:\/\/example.com" title="标题"/);
});

test('serialized composer links normalize and colon-prefixed references retain their colon', () => {
  const { html } = render(':[说明](codex-text-link:///project/note.md)\n[转义\\]标签](path.md)');
  assert.match(html, /:<a href="\/project\/note.md">说明/);
  assert.match(html, /href="path.md">转义]标签/);
});

test('incomplete composer links and escaped markup remain readable text', () => {
  const { html } = render('[未写完](path\n\n\\![原样](path)\n\n`![code](path)`');
  assert.match(html, /\[未写完\]\(path/);
  assert.doesNotMatch(html, /<img\b/);
  assert.match(html, /<code>!\[code\]\(path\)<\/code>/);
});

test('raw user HTML is literal, with only the native plain br exception', () => {
  const { html } = render('<b>文字</b><br>换行\n\n<img src="https://example.com/a.png" onerror="alert(1)">\n\n<script>alert(1)</script>');
  assert.match(html, /&lt;b&gt;文字&lt;\/b&gt;<br>换行/);
  assert.match(html, /&lt;img src=/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<(?:img|script|b)\b/);
});
