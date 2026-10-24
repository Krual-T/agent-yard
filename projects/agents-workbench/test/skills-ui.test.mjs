import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { lexer } from 'marked';
import { standaloneSkills, groupSkills, skillDisplayName, skillDescription, visibleSkills, skillTryPrompt, skillPreviewMarkdown, isPluginSkill } from '../public/skills.mjs';

const source = (await readFile(new URL('../public/skills.mjs', import.meta.url), 'utf8')).replaceAll('export function ', 'function ');
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((done, fail) => { resolve = done; reject = fail; }); return { promise, resolve, reject }; }
const skill = (name, fields = {}) => ({ name, path: `/home/tester/.agents/skills/${name}/SKILL.md`, scope: 'user', enabled: true, description: `Description of ${name}`, icons: [], ...fields });
const row = (cwd, skills, errors = []) => ({ cwd, skills, errors });

function harness({ data = [row('/default', [skill('imagegen')])], initial = {}, markdown = '# Skill\n\nRaw **Markdown**\n' } = {}) {
  const calls = [], visibility = [], tries = [], notices = [], copies = [], rendered = [], documentListeners = new Map();
  const current = { cwds: ['/default', '/projects/A', '/projects/B'], currentCwd: '/projects/B', connected: true, supported: true, generation: 1, canTry: true, ...initial };
  const matches = (element, selector) => {
    if (selector.startsWith('.')) return element.className.split(' ').includes(selector.slice(1));
    if (selector.startsWith('#')) return element.id === selector.slice(1);
    const attribute = selector.match(/^\[([^=\]^]+)(\^?=)?(?:"([^"]*)")?\]$/);
    if (attribute) {
      const name = attribute[1], value = name.startsWith('data-') ? element.dataset[name.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase())] : element.getAttribute(name);
      return attribute[2] === '^=' ? value?.startsWith(attribute[3]) : attribute[2] ? value === attribute[3] : value !== undefined && value !== null;
    }
    return element.tagName.toLowerCase() === selector;
  };
  class Element {
    constructor(tag = 'div') {
      this.tagName = tag.toUpperCase(); this.children = []; this.parentElement = null; this.listeners = new Map(); this.attributes = new Map(); this.dataset = {}; this.className = ''; this._text = ''; this.hidden = false; this.disabled = false; this.open = false; this.value = ''; this.inert = false;
      this.classList = {
        contains: name => this.className.split(' ').includes(name),
        toggle: (name, force) => { const names = new Set(this.className.split(' ').filter(Boolean)); const enabled = force ?? !names.has(name); if (enabled) names.add(name); else names.delete(name); this.className = [...names].join(' '); return enabled; },
      };
    }
    get textContent() { return this._text + this.children.map(child => child.textContent).join(''); }
    set textContent(value) { this._text = String(value ?? ''); this.children.forEach(child => { child.parentElement = null; }); this.children = []; }
    get isConnected() { return this === document.body || Boolean(this.parentElement?.isConnected); }
    append(...children) { for (const child of children) { child.remove(); child.parentElement = this; this.children.push(child); } }
    replaceChildren(...children) { this.children.forEach(child => { child.parentElement = null; }); this.children = []; this._text = ''; this.append(...children); }
    remove() { if (this.parentElement) { this.parentElement.children = this.parentElement.children.filter(child => child !== this); this.parentElement = null; } }
    setAttribute(name, value) { this.attributes.set(name, String(value)); }
    getAttribute(name) { return this.attributes.get(name) ?? null; }
    removeAttribute(name) { this.attributes.delete(name); }
    addEventListener(name, listener) { if (!this.listeners.has(name)) this.listeners.set(name, []); this.listeners.get(name).push(listener); }
    emit(name, props = {}) {
      const event = { target: this, key: '', preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, ...props };
      for (const listener of this.listeners.get(name) || []) listener(event);
      return event;
    }
    click() { if (!this.disabled) this.emit('click'); }
    querySelectorAll(selector) { return this.children.flatMap(child => [...(matches(child, selector) ? [child] : []), ...child.querySelectorAll(selector)]); }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    closest(selector) { return selector.split(',').some(part => matches(this, part)) ? this : this.parentElement?.closest(selector); }
    focus() { document.activeElement = this; }
    select() { this.selectionStart = 0; this.selectionEnd = this.value.length; }
    showModal() { this.open = true; this.querySelector('button')?.focus(); }
    close() { if (this.open) { this.open = false; this.emit('close'); } }
    getBoundingClientRect() { return { left: 20, right: 750, top: 20, bottom: 700 }; }
  }
  const document = { body: new Element('body'), activeElement: null, createElement: tag => new Element(tag), addEventListener: (name, listener) => { if (!documentListeners.has(name)) documentListeners.set(name, []); documentListeners.get(name).push(listener); } };
  const elements = new Map(['skills-page', 'open-skills', 'open-menu', 'prompt', 'other-control'].map(id => { const element = new Element(id === 'skills-page' ? 'main' : id === 'prompt' ? 'textarea' : 'button'); element.id = id; document.body.append(element); return [id, element]; }));
  const $ = id => elements.get(id) || document.body.querySelector(`#${id}`);
  let server = structuredClone(data), respond, clipboardError, clipboardWrite = async text => { copies.push(text); };
  const normal = async (path, options = {}) => {
    const url = new URL(path, 'http://workbench.test');
    if (url.pathname === '/api/skills/enabled') {
      const { cwd, name, path: skillPath, enabled } = options.body;
      const target = server.find(entry => entry.cwd === cwd)?.skills.find(item => name ? item.name === name : item.path === skillPath);
      if (!target) throw Object.assign(new Error('skill is stale'), { code: 'SKILLS_STALE', status: 409 });
      for (const entry of server) for (const item of entry.skills) if (name ? item.name === name : item.path === skillPath) item.enabled = enabled;
      return { effectiveEnabled: enabled };
    }
    if (url.pathname === '/api/skills/detail') return { cwd: url.searchParams.get('cwd'), name: 'imagegen', path: url.searchParams.get('path'), markdown };
    if (url.pathname === '/api/skills') return structuredClone({ data: server });
    throw new Error(`Unexpected request: ${path}`);
  };
  respond = normal;
  const sandbox = {
    document, URLSearchParams, AbortController,
    navigator: { clipboard: { writeText: async text => { if (clipboardError) throw clipboardError; return clipboardWrite(text); } } },
    $, api: (path, options) => { calls.push({ path, ...options }); return respond(path, options); }, context: () => current,
    renderMarkdown: (element, raw) => { rendered.push(raw); element.textContent = `rendered:${raw}`; },
    onVisibilityChange: value => visibility.push(value), onTry: (item, text) => tries.push({ skill: item, prompt: text, cwd: current.currentCwd }), showNotice: message => notices.push(message),
  };
  vm.createContext(sandbox); vm.runInContext(source, sandbox);
  const page = vm.runInContext('createSkillsPage({ $, api, context, renderMarkdown, onVisibilityChange, onTry, showNotice })', sandbox);
  const flush = async () => { for (let i = 0; i < 5; i++) await tick(); };
  const cards = section => (section ? $('skills-results').querySelector(`[data-skill-section="${section}"]`) : $('skills-results')).querySelectorAll('.skills-card');
  const openSkill = async (name = 'imagegen', section = 'installed') => { const target = cards(section).find(item => item.dataset.skillName === name); assert.ok(target, `card ${name}`); target.click(); await flush(); return target; };
  return { page, current, $, document, calls, visibility, tries, notices, copies, rendered, normal, flush, cards, openSkill,
    respond: callback => { respond = callback; }, setData: value => { server = structuredClone(value); }, getData: () => server,
    clipboardError: error => { clipboardError = error; },
    clipboardRespond: callback => { clipboardWrite = callback; },
    readCalls: () => calls.filter(call => new URL(call.path, 'http://test').pathname === '/api/skills'),
    writeCalls: () => calls.filter(call => call.path === '/api/skills/enabled'),
    documentEvent: (name, event) => { for (const listener of documentListeners.get(name) || []) listener(event); },
  };
}

test('standalone selection follows native path, scope, tie-breaking and source rules across all registered roots', () => {
  const selected = standaloneSkills([
    row('/projects/A', [skill('shared', { scope: 'system' }), skill('alpha', { scope: 'repo', path: '/projects/A/.agents/skills/alpha/SKILL.md' }), skill('plugin-metadata', { pluginId: 'bundle' }), skill('plugin-cache', { path: '/home/tester/.codex/plugins/cache/vendor/bundle/1/skills/tool/SKILL.md' })]),
    row('/projects/B', [skill('shared', { scope: 'user' }), skill('shared', { scope: 'repo', path: '/projects/B/.agents/skills/shared-z/SKILL.md' }), skill('shared', { scope: 'repo', path: '/projects/B/.agents/skills/shared-a/SKILL.md', enabled: false }), skill('beta', { scope: 'repo', path: '/projects/B/deep/.agents/skills/beta/SKILL.md' }), skill('alpha', { scope: 'repo', path: '/projects/A/.agents/skills/alpha/SKILL.md' })]),
  ]);
  assert.deepEqual(selected.map(item => item.name), ['alpha', 'beta', 'shared']);
  assert.equal(selected[2].path, '/projects/B/.agents/skills/shared-a/SKILL.md');
  assert.equal(selected[2].enabled, false);
  assert.equal(selected[0].cwd, '/projects/A');
  assert.deepEqual(groupSkills(selected, ['/projects/A', '/projects/B', '/projects/B/deep']).map(group => group.label), ['A', 'deep', 'B']);
  assert.equal(groupSkills([skill('adjacent', { scope: 'repo', path: '/projects/AB/skill.md' })], ['/projects/A'])[0].label, '团队');
  assert.equal(isPluginSkill(skill('direct', { path: '/plugins/direct/SKILL.md' })), true);
  assert.equal(isPluginSkill(skill('ordinary', { path: '/plugins/work/.agents/skills/ordinary/SKILL.md' })), false);
  assert.equal(skillDisplayName(skill('openai-api-and-cli:pdfs')), 'OpenAI API and CLI: PDFs');
  assert.equal(skillDescription(skill('legacy', { interface: { shortDescription: '  Interface description  ' }, short_description: 'old' })), 'Interface description');
});

test('Try now preserves native name, escaping, default prompt and trailing-space rules', () => {
  assert.equal(skillTryPrompt(skill('ImageGen')), '[$ImageGen](/home/tester/.agents/skills/ImageGen/SKILL.md) ');
  assert.equal(skillTryPrompt(skill('ImageGen', { interface: { defaultPrompt: '  Create an image  ' } })), 'Create an image [$ImageGen](/home/tester/.agents/skills/ImageGen/SKILL.md) ');
  assert.equal(skillTryPrompt(skill('ImageGen', { interface: { defaultPrompt: 'Use [$imagegen](/another/path)' } })), 'Use [$imagegen](/another/path) ');
  assert.equal(skillTryPrompt(skill('Foo', { path: '', interface: { defaultPrompt: 'Use $foo today' } })), 'Use $foo today ');
  assert.equal(skillTryPrompt(skill('a[b](c)\\d', { path: '/a)b\\c' })), '[$a\\[b\\]\\(c)\\\\d](/a\\)b\\\\c) ');
  assert.equal(visibleSkills(Array(7)).length, 7);
  assert.equal(visibleSkills(Array(8)).length, 8);
  assert.equal(visibleSkills(Array(9)).length, 6);
  assert.equal(visibleSkills(Array(9), true).length, 9);
});

test('skill references in paths with spaces remain Markdown links with the exact filesystem destination', () => {
  for (const path of ['/work/My project/skills/imagegen/SKILL.md', '/work/a (b) <c>/SKILL.md']) {
    const reference = skillTryPrompt(skill('imagegen', { path })).trim();
    const link = lexer(reference)[0].tokens[0];
    assert.equal(link.type, 'link'); assert.equal(link.text, '$imagegen'); assert.equal(link.href, path);
  }
});

test('preview separates frontmatter and the repeated first title from instructions without parsing or changing the raw source', () => {
  const lf = '---\nname: imagegen\ndescription: Generate images\n---\n\n# ImageGen\n\nUse this skill.\n\n## Options\nKeep this section.\n';
  assert.equal(skillPreviewMarkdown(lf), 'Use this skill.\n\n## Options\nKeep this section.\n');
  assert.equal(skillPreviewMarkdown(lf.replaceAll('\n', '\r\n')), 'Use this skill.\n\n## Options\nKeep this section.\n');
  assert.equal(skillPreviewMarkdown('\n \n# Different title\n\nRead these instructions.\n\n# Later heading\nPreserve later headings.\n'), 'Read these instructions.\n\n# Later heading\nPreserve later headings.\n');
  assert.equal(skillPreviewMarkdown('\n## Instructions\nNo metadata.\n'), '## Instructions\nNo metadata.\n');
  assert.equal(skillPreviewMarkdown('Lead paragraph.\n\n# Later title\nKeep it.'), 'Lead paragraph.\n\n# Later title\nKeep it.');
  const unclosed = '---\nname: incomplete\ndescription: Missing closing fence\n\n# Still source\n';
  assert.equal(skillPreviewMarkdown(unclosed), unclosed);
  assert.equal(skillPreviewMarkdown('---\nname: metadata-only\n---\n'), '');
  assert.equal(skillPreviewMarkdown('\n# Title only\n \n'), '');
  assert.equal(skillPreviewMarkdown(' \n\t'), '');
});

test('page is lazy, opens before connection, maintains navigation semantics and never steals focus on focus:false', async () => {
  const h = harness({ initial: { connected: false, supported: false } });
  assert.equal(h.$('skills-page').hidden, true); assert.equal(h.$('skills-page').inert, true); assert.equal(h.calls.length, 0);
  await h.page.open();
  assert.equal(h.$('skills-page').hidden, false); assert.equal(h.$('skills-page').inert, false);
  assert.equal(h.$('open-skills').getAttribute('aria-current'), 'page');
  assert.equal(h.$('open-skills').disabled, true); assert.equal(h.calls.length, 0);
  assert.match(h.$('skills-page').textContent, /连接已断开/);
  h.current.connected = true; h.current.supported = true; await h.page.syncContext();
  assert.equal(h.$('open-skills').disabled, false); assert.equal(h.readCalls().length, 1);
  const scope = new URL(h.readCalls()[0].path, 'http://test').searchParams.getAll('cwd');
  assert.deepEqual(scope, ['/default', '/projects/A', '/projects/B']);
  await h.page.open(); assert.equal(h.readCalls().length, 1);
  h.$('other-control').focus(); h.page.close({ focus: false });
  assert.equal(h.document.activeElement, h.$('other-control')); assert.equal(h.$('skills-page').inert, true);
  assert.equal(h.$('open-skills').getAttribute('aria-current'), null);
  await h.page.open(); h.$('skills-back').click(); assert.equal(h.document.activeElement, h.$('prompt'));
  assert.deepEqual(h.visibility, [true, false, true, false]);
});

test('overview and sources collapse only from nine, expand all locally, and search all skills without collapsing', async () => {
  const data = [row('/projects/A', Array.from({ length: 10 }, (_, index) => skill(`tool-${index}`, { scope: 'repo', path: `/projects/A/.agents/skills/tool-${index}/SKILL.md` })))];
  const h = harness({ data }); await h.page.open();
  assert.equal(h.cards('installed').length, 6); assert.equal(h.cards('source:A').length, 6);
  const more = h.$('skills-results').querySelector('.skills-show-more'); assert.match(more.textContent, /Tool 6、Tool 7，还有 2 项/); more.click();
  assert.equal(h.cards('installed').length, 10); assert.equal(h.cards('source:A').length, 6); assert.equal(h.readCalls().length, 1);
  h.$('skills-results').querySelector('.skills-show-more').click(); assert.equal(h.cards('installed').length, 6);
  h.$('skills-search').value = ' TOOL '; h.$('skills-search').emit('input');
  assert.equal(h.cards().length, 10); assert.equal(h.$('skills-results').querySelector('.skills-show-more'), null);
  h.$('skills-search').value = 'no match'; h.$('skills-search').emit('input'); assert.match(h.$('skills-results').textContent, /没有找到/);
});

test('detail and icon use the skill scan cwd, copy the complete raw source and Try now only pre-fills in the current project', async () => {
  const raw = '---\nname: unsafe\n---\n\n<script>alert(1)</script>\n\n[relative](scripts/tool.mjs)\n![image](image.png)\n';
  const item = skill('custom', { scope: 'repo', path: '/projects/A/.agents/skills/custom/SKILL.md', icons: ['small', 'large'], interface: { displayName: 'My Skill', defaultPrompt: '  Complete this task  ' } });
  const h = harness({ data: [row('/projects/A', [item])], markdown: raw }); await h.page.open(); await h.openSkill('custom');
  assert.equal(h.$('skills-detail').open, true); assert.equal(h.$('skills-detail-title').textContent, 'My Skill');
  const detail = new URL(h.calls.find(call => call.path.startsWith('/api/skills/detail?')).path, 'http://test'); assert.equal(detail.searchParams.get('cwd'), '/projects/A'); assert.equal(detail.searchParams.get('path'), item.path);
  assert.deepEqual(h.rendered, ['<script>alert(1)</script>\n\n[relative](scripts/tool.mjs)\n![image](image.png)\n']); h.$('skills-copy').click(); await h.flush(); assert.deepEqual(h.copies, [raw]);
  const images = h.$('skills-page').querySelectorAll('img'); assert.ok(images.length >= 2); assert.ok(images.every(image => image.src.startsWith('/api/skills/icon?')));
  const image = images[0], fallback = image.parentElement.querySelector('.skills-icon-fallback'); image.emit('load'); assert.equal(fallback.hidden, true); image.emit('error'); assert.equal(fallback.hidden, false); assert.equal(image.parentElement, null);
  h.current.currentCwd = '/projects/B'; h.page.syncContext(); assert.equal(h.readCalls().length, 1);
  h.$('skills-try').click(); assert.equal(h.tries.length, 1); assert.equal(h.tries[0].cwd, '/projects/B');
  assert.equal(h.tries[0].prompt, 'Complete this task [$custom](/projects/A/.agents/skills/custom/SKILL.md) ');
  assert.equal(h.writeCalls().length, 0); assert.equal(h.$('skills-detail').open, false); assert.equal(h.page.isOpen(), false);
});

test('CRLF source renders only the instruction body and Copy Markdown retains every original character', async () => {
  const raw = '---\r\nname: imagegen\r\ndescription: Generate an image\r\n---\r\n\r\n# ImageGen\r\n\r\nCreate an image from this prompt.\r\n';
  const h = harness({ markdown: raw }); await h.page.open(); await h.openSkill();
  assert.deepEqual(h.rendered, ['Create an image from this prompt.\n']);
  assert.equal(h.$('skills-copy').disabled, false); h.$('skills-copy').click(); await h.flush(); assert.deepEqual(h.copies, [raw]);
});

test('metadata-only and title-only skills have an explicit empty preview while their complete source remains copyable', async () => {
  for (const raw of ['---\nname: imagegen\ndescription: Metadata only\n---\n', '# ImageGen\n\n', '']) {
    const h = harness({ markdown: raw }); await h.page.open(); await h.openSkill();
    assert.equal(h.rendered.length, 0); assert.equal(h.$('skills-markdown').textContent, ''); assert.match(h.$('skills-detail').textContent, /暂无使用说明/);
    assert.equal(h.$('skills-copy').disabled, false); h.$('skills-copy').click(); await h.flush(); assert.deepEqual(h.copies, [raw]);
    assert.match(h.$('skills-detail').textContent, /暂无使用说明/);
  }
});

test('detail failures remain separate from readable partial scans and clipboard failures are shown inside the dialog', async () => {
  const h = harness({ data: [row('/default', [skill('imagegen')], [{ path: '/broken/SKILL.md', message: 'Invalid metadata' }])] });
  h.respond((path, options) => path.startsWith('/api/skills/detail?') ? Promise.reject(new Error('file unavailable')) : h.normal(path, options));
  await h.page.open(); await h.openSkill();
  assert.equal(h.cards('installed').length, 1); assert.match(h.$('skills-scan-errors').textContent, /Invalid metadata/); assert.match(h.$('skills-detail').textContent, /file unavailable/);
  assert.equal(h.$('skills-copy').disabled, true); assert.equal(h.$('skills-try').disabled, false);
  h.respond(h.normal); h.$('skills-detail').querySelector('.skills-read-retry').click(); await h.flush();
  h.clipboardError(new Error('denied')); h.$('skills-copy').click(); await h.flush();
  assert.match(h.$('skills-detail').textContent, /剪贴板权限/); assert.equal(h.notices.length, 0);
});

test('pending copy accepts one click and its old receipt cannot change a subsequently opened detail', async () => {
  const h = harness({ data: [row('/default', [skill('imagegen'), skill('other')])] }); await h.page.open(); await h.openSkill();
  const receipt = deferred(); let copyCalls = 0;
  h.clipboardRespond(() => { copyCalls++; return receipt.promise; });
  h.$('skills-copy').click(); h.$('skills-copy').click();
  assert.equal(copyCalls, 1); assert.equal(h.$('skills-copy').disabled, true);
  h.$('skills-detail').querySelector('.skills-detail-close').click(); await h.openSkill('other');
  assert.equal(h.$('skills-copy').textContent, '复制 Markdown');
  receipt.resolve(); await h.flush();
  assert.equal(h.$('skills-detail-title').textContent, 'Other'); assert.equal(h.$('skills-copy').textContent, '复制 Markdown'); assert.equal(h.$('skills-copy').disabled, false);
});

test('switches use native selectors and effective receipts, retaining a pending write over close and reopen', async () => {
  const h = harness({ data: [row('/projects/A', [skill('plain'), skill('namespace:tool')])] }); await h.page.open(); await h.openSkill('plain');
  const pending = deferred(); h.respond((path, options) => path === '/api/skills/enabled' ? pending.promise : h.normal(path, options));
  h.$('skills-enabled').click(); h.$('skills-enabled').click();
  assert.equal(h.writeCalls().length, 1); assert.equal(h.$('skills-enabled').disabled, true); assert.equal(h.$('skills-try').disabled, true);
  assert.deepEqual(JSON.parse(JSON.stringify(h.writeCalls()[0].body)), { cwd: '/projects/A', path: '/home/tester/.agents/skills/plain/SKILL.md', enabled: false });
  h.page.close({ focus: false }); await h.page.open(); await h.openSkill('plain');
  assert.equal(h.$('skills-enabled').disabled, true); assert.equal(h.writeCalls().length, 1);
  // Native may keep the skill enabled; the receipt, followed by a read, decides the UI.
  pending.resolve({ effectiveEnabled: true }); await h.flush();
  assert.equal(h.$('skills-enabled').getAttribute('aria-checked'), 'true'); assert.equal(h.$('skills-enabled').disabled, false);
  h.$('skills-detail').querySelector('.skills-detail-close').click(); await h.openSkill('namespace:tool'); h.respond(h.normal); h.$('skills-enabled').click(); await h.flush();
  assert.deepEqual(JSON.parse(JSON.stringify(h.writeCalls()[1].body)), { cwd: '/projects/A', name: 'namespace:tool', enabled: false });
  assert.equal(h.$('skills-enabled').getAttribute('aria-checked'), 'false'); assert.equal(h.$('skills-try').disabled, true);
});

test('all completed writes start a read after the receipt, and uncertain or stale results stay locked if that read fails', async () => {
  for (const error of [Object.assign(new Error('timeout'), { uncertain: true }), Object.assign(new Error('stale'), { code: 'SKILLS_STALE', status: 409 }), new Error('write rejected')]) {
    const h = harness(); await h.page.open(); await h.openSkill();
    h.respond((path, options) => path === '/api/skills/enabled' ? Promise.reject(error) : path.startsWith('/api/skills?') ? Promise.reject(new Error('read unavailable')) : h.normal(path, options));
    h.$('skills-enabled').click(); await h.flush();
    const uncertain = Boolean(error.uncertain || error.code === 'SKILLS_STALE');
    assert.equal(h.$('skills-enabled').disabled, uncertain); assert.equal(h.$('skills-try').disabled, uncertain); assert.equal(h.writeCalls().length, 1); assert.equal(h.readCalls().length, 2);
    h.page.close({ focus: false }); await h.page.open(); await h.openSkill(); assert.equal(h.$('skills-enabled').disabled, uncertain);
    h.respond(h.normal);
    h.$('skills-detail').querySelector('.skills-reconcile').click(); await h.flush();
    assert.equal(h.writeCalls().length, 1); assert.equal(h.readCalls().length, 3); assert.match(h.readCalls()[2].path, /forceReload=1/);
    assert.equal(h.$('skills-enabled').disabled, false); assert.equal(h.$('skills-try').disabled, false);
    assert.equal(h.$('skills-detail').querySelector('.skills-reconcile'), null);
  }
});

test('a read started while a write is pending cannot clear its later uncertainty', async () => {
  const h = harness(); await h.page.open(); await h.openSkill();
  const writing = deferred(), reading = deferred(), reconcile = deferred(); let reads = 0;
  h.respond((path, options) => path === '/api/skills/enabled' ? writing.promise : path.startsWith('/api/skills?') ? ++reads === 1 ? reading.promise : reconcile.promise : h.normal(path, options));
  h.$('skills-enabled').click(); h.page.handleEvent({ method: 'skills/changed', params: {} });
  writing.reject(Object.assign(new Error('lost receipt'), { uncertain: true })); await h.flush(); reading.resolve({ data: h.getData() }); await h.flush();
  assert.equal(h.$('skills-enabled').disabled, true); assert.match(h.$('skills-detail').textContent, /尚未确认/); assert.equal(h.writeCalls().length, 1); assert.equal(reads, 2);
  reconcile.resolve({ data: h.getData() }); await h.flush(); assert.equal(h.$('skills-enabled').disabled, false); assert.match(h.$('skills-detail').textContent, /状态已刷新/);
});

test('bursts of skills changes share one in-flight list and one trailing read, and invalidated responses cannot commit', async () => {
  const h = harness(), first = deferred(), trailing = deferred(); let reads = 0;
  h.respond((path, options) => path.startsWith('/api/skills?') ? ++reads === 1 ? first.promise : trailing.promise : h.normal(path, options));
  const opening = h.page.open();
  for (let index = 0; index < 10; index++) h.page.handleEvent({ method: 'skills/changed', params: {} });
  assert.equal(h.readCalls().length, 1); assert.equal(h.readCalls()[0].signal.aborted, false);
  first.resolve({ data: [row('/default', [skill('stale')])] }); await h.flush();
  assert.equal(h.readCalls().length, 2); assert.equal(h.cards().length, 0);
  trailing.resolve({ data: [row('/default', [skill('fresh')])] }); await opening; await h.flush();
  assert.deepEqual(h.cards('installed').map(card => card.dataset.skillName), ['fresh']); assert.equal(h.readCalls().length, 2);
});

test('skills invalidation clears the old detail and copy action until fresh Markdown arrives', async () => {
  const h = harness(); await h.page.open(); await h.openSkill();
  const freshBody = deferred(); h.respond((path, options) => path.startsWith('/api/skills/detail?') ? freshBody.promise : h.normal(path, options));
  h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  assert.equal(h.$('skills-copy').disabled, true); assert.equal(h.$('skills-markdown').textContent, '');
  freshBody.resolve({ markdown: '# Updated source\n\nUpdated instructions.\n' }); await h.flush();
  assert.equal(h.$('skills-copy').disabled, false); assert.equal(h.rendered.at(-1), 'Updated instructions.\n');
  h.$('skills-copy').click(); await h.flush(); assert.deepEqual(h.copies, ['# Updated source\n\nUpdated instructions.\n']);
});

test('the shared detail coalesces repeated invalidations while discarding the old body and pending copy receipt', async () => {
  const h = harness(); await h.page.open(); await h.openSkill();
  const copying = deferred(), first = deferred(), trailing = deferred(); let copies = 0, bodies = 0;
  h.clipboardRespond(() => { copies++; return copying.promise; }); h.$('skills-copy').click();
  h.respond((path, options) => path.startsWith('/api/skills/detail?') ? ++bodies === 1 ? first.promise : trailing.promise : h.normal(path, options));
  h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  for (let index = 0; index < 8; index++) h.page.handleEvent({ method: 'skills/changed', params: {} }); await h.flush();
  assert.equal(bodies, 1); assert.equal(h.$('skills-copy').disabled, true);
  copying.resolve(); first.resolve({ markdown: '# Stale\n\nOutdated instructions.' }); await h.flush();
  assert.equal(bodies, 2); assert.equal(h.$('skills-copy').textContent, '复制 Markdown'); assert.equal(h.$('skills-markdown').textContent, '');
  trailing.resolve({ markdown: '# Fresh\n\nNew instructions.' }); await h.flush();
  assert.equal(h.rendered.at(-1), 'New instructions.'); assert.equal(h.$('skills-copy').disabled, false); assert.equal(copies, 1);
});

test('scope and generation changes discard stale lists and details, and unscoped skills notifications re-read all roots', async () => {
  const h = harness(), first = deferred(); h.respond((path, options) => path.startsWith('/api/skills?') ? first.promise : h.normal(path, options));
  const opening = h.page.open();
  h.current.cwds = ['/replacement']; h.current.generation = 2; h.setData([row('/replacement', [skill('new')])]); h.respond(h.normal); await h.page.syncContext();
  first.resolve({ data: [row('/default', [skill('old')])] }); await opening; await h.flush();
  assert.deepEqual(h.cards('installed').map(card => card.dataset.skillName), ['new']);
  const body = deferred(); h.respond((path, options) => path.startsWith('/api/skills/detail?') ? body.promise : h.normal(path, options));
  await h.openSkill('new'); h.current.generation = 3; h.respond(h.normal); await h.page.syncContext(); body.resolve({ markdown: 'STALE BODY' }); await h.flush();
  assert.equal(h.$('skills-detail').open, false); assert.ok(!h.rendered.includes('STALE BODY'));
  const previousReads = h.readCalls().length;
  assert.equal(h.page.handleEvent({ method: 'skills/changed', params: {} }), true); await h.flush();
  assert.equal(h.readCalls().length, previousReads + 1); assert.deepEqual(new URL(h.readCalls().at(-1).path, 'http://test').searchParams.getAll('cwd'), ['/replacement']);
  assert.equal(h.page.handleEvent({ method: 'thread/updated', params: {} }), false); assert.equal(h.writeCalls().length, 0);
});

test('ordinary list failure preserves prior results and waits for explicit refresh rather than retrying on every context update', async () => {
  const h = harness(); await h.page.open();
  h.respond((path, options) => path.startsWith('/api/skills?') ? Promise.reject(new Error('scan offline')) : h.normal(path, options));
  h.$('skills-refresh').click(); await h.flush(); assert.equal(h.cards('installed').length, 1); assert.match(h.$('skills-page').textContent, /scan offline/);
  h.page.syncContext(); h.page.syncContext(); await h.flush(); assert.equal(h.readCalls().length, 2);
  h.respond(h.normal); h.$('skills-refresh').click(); await h.flush(); assert.equal(h.readCalls().length, 3); assert.ok(!h.$('skills-page').textContent.includes('scan offline'));
});

test('keyboard search and source tabs retain native navigation, and canTry changes do not reload the all-project list', async () => {
  const h = harness({ data: [row('/default', [skill('imagegen'), skill('team-tool', { path: '/projects/A/.agents/skills/team/SKILL.md', scope: 'repo' })])] }); await h.page.open();
  const event = { key: 'f', ctrlKey: true, target: h.$('skills-title'), preventDefault() { this.defaultPrevented = true; } };
  h.documentEvent('keydown', event); assert.equal(h.document.activeElement, h.$('skills-search')); assert.equal(event.defaultPrevented, true);
  h.$('skills-search').emit('keydown', { key: 'ArrowDown' }); assert.equal(h.document.activeElement, h.cards()[0]);
  const tabs = h.$('skills-results').querySelectorAll('[role="tab"]'); tabs[0].emit('keydown', { key: 'ArrowRight' });
  assert.equal(h.document.activeElement.getAttribute('aria-selected'), 'true'); assert.equal(h.document.activeElement.textContent, 'A');
  await h.openSkill(); h.current.canTry = false; h.page.syncContext(); assert.equal(h.$('skills-try').disabled, true); assert.equal(h.readCalls().length, 1);
  h.current.canTry = true; h.page.syncContext(); assert.equal(h.$('skills-try').disabled, false);
  const edit = { key: 'f', ctrlKey: true, target: h.$('prompt'), preventDefault() { this.defaultPrevented = true; } }; h.documentEvent('keydown', edit); assert.equal(edit.defaultPrevented, undefined);
});
