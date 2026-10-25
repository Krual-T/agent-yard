import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const source = (await readFile(new URL('../public/attachments.mjs', import.meta.url), 'utf8')).replace(/^import .+;\n/, '').replace(/^export /gm, '');
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==';
const image = (id = randomUUID()) => ({ id, dataUrl: png, name: `${id}.png`, type: 'image/png', size: 70 });
const plain = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setImmediate(resolve));
function deferred() { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b; }); return { promise, resolve, reject }; }
function memoryStorage(initial = []) {
  return { value: plain(initial), async load() { return plain(this.value); }, async save(value) { this.value = plain(value); } };
}

function harness(storage = memoryStorage()) {
  const elements = new Map(), events = new Map(), readers = [], images = [], notices = [], revoked = [];
  class Element {
    constructor() { this.children = []; this.events = new Map(); this.dataset = {}; this.classList = { add() {}, remove() {} }; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute(key, value) { this[key] = value; }
    removeAttribute(key) { delete this[key]; }
    getAttribute(key) { return this[key]; }
    addEventListener(key, handler) { this.events.set(key, handler); }
    fire(key, event = {}) { return this.events.get(key)?.(event); }
    querySelectorAll(selector) { return this.children.flatMap(child => [child, ...child.querySelectorAll(selector)]).filter(child => `.${child.className}` === selector); }
    showModal() { this.open = true; }
    close() { this.open = false; this.fire('close'); }
    focus() {}
    click() { if (!this.disabled) this.fire('click'); }
  }
  const $ = key => { if (!elements.has(key)) elements.set(key, new Element()); return elements.get(key); };
  const context = { key: 'thread-a', cwd: '/workspace', supported: true, loading: false };
  const sandbox = {
    document: { createElement: () => new Element() }, window: { addEventListener: (key, handler) => events.set(key, handler) },
    crypto: { randomUUID }, Event,
    URL: { createObjectURL: () => `blob:${randomUUID()}`, revokeObjectURL: url => revoked.push(url) },
    Image: class extends Element { constructor() { super(); this.naturalWidth = this.naturalHeight = 1; images.push(this); } },
    FileReader: class { constructor() { readers.push(this); } readAsDataURL(file) { this.file = file; } abort() { this.onabort?.(); } },
  };
  vm.createContext(sandbox); vm.runInContext(source, sandbox);
  const attachments = sandbox.createAttachments({ $, context: () => context, draftStorage: storage, showNotice: notice => notices.push(notice) });
  attachments.syncContext();
  const leave = () => { const event = { preventDefault() { this.prevented = true; } }; events.get('beforeunload')(event); return Boolean(event.prevented); };
  const add = (file = { name: 'picked.png', type: 'image/png', size: 70 }) => {
    $('attach-images').click(); $('image-input').files = [file]; $('image-input').fire('change');
  };
  const finishRead = (index = readers.length - 1) => {
    readers[index].result = png; readers[index].onload(); images[index].onload();
  };
  const cards = () => $('composer-attachments').children;
  const remove = (index = 0) => cards()[index].children.find(child => child.className === 'attachment-remove').click();
  return { $, context, attachments, storage, notices, images, readers, revoked, leave, add, finishRead, cards, remove };
}

test('reload restores image previews and names in their own chat and project scopes', async () => {
  const photo = image('photo'), projectPhoto = image('project-photo');
  const h = harness(memoryStorage([{ scope: 'thread-a', items: [photo] }, { scope: 'project:/project', items: [projectPhoto] }]));
  assert.equal(h.attachments.pending(), true); assert.equal(h.$('attach-images').disabled, true);
  await tick();
  assert.deepEqual(plain(h.attachments.snapshot().items), [photo]); assert.equal(h.cards()[0].dataset.attachmentName, photo.name);
  assert.equal(h.cards()[0].children[0].children[0].src, png); assert.equal(h.leave(), false);
  h.context.key = 'thread-b'; h.attachments.syncContext(); assert.equal(h.attachments.hasImages(), false);
  h.context.key = 'project:/project'; h.attachments.syncContext(); assert.deepEqual(plain(h.attachments.snapshot().items), [projectPhoto]);
  assert.equal(h.attachments.pending(), false);
});

test('chosen files persist only after both file reading and image decoding complete', async () => {
  const h = harness(); await tick(); h.add();
  assert.equal(h.attachments.pending(), true); assert.equal(h.leave(), true);
  h.readers[0].result = png; h.readers[0].onload(); await tick();
  assert.deepEqual(h.storage.value, []); assert.equal(h.attachments.pending(), true);
  h.images[0].onload(); await tick();
  assert.equal(h.attachments.pending(), false); assert.equal(h.leave(), false);
  const restored = harness(h.storage); await tick();
  assert.equal(restored.attachments.snapshot().items[0].name, 'picked.png');
  assert.equal(restored.attachments.snapshot().items[0].dataUrl, png);
});

test('removed or unreadable files cannot reappear when their old readers finish', async () => {
  const h = harness(); await tick(); h.add();
  const reader = h.readers[0], loaded = reader.onload; h.remove(); reader.result = png; loaded(); await tick();
  assert.equal(h.attachments.hasImages(), false); assert.deepEqual(h.storage.value, []); assert.ok(h.revoked.length);
  h.add(); h.images[1].naturalWidth = 0; h.finishRead(); await tick();
  assert.equal(h.attachments.pending(), true); assert.deepEqual(h.storage.value, []); assert.equal(h.leave(), true);
});

test('storage failure retains sendable pictures and protects unsaved changes on reload', async () => {
  const storage = memoryStorage(); storage.save = async () => { throw new Error('quota'); };
  const h = harness(storage); await tick(); h.add(); h.finishRead(); await tick();
  assert.equal(h.attachments.snapshot().items.length, 1); assert.equal(h.attachments.pending(), false);
  assert.equal(h.notices.length, 1); assert.equal(h.leave(), true);
  storage.save = async value => { storage.value = plain(value); };
  h.attachments.restore(h.attachments.snapshot()); await tick(); assert.equal(h.leave(), false);
});

test('unavailable recovery releases the input so a new image can still be sent', async () => {
  const storage = memoryStorage(); storage.load = async () => { throw new Error('unavailable'); };
  const h = harness(storage); await tick();
  assert.equal(h.attachments.pending(), false); assert.equal(h.$('attach-images').disabled, false); assert.equal(h.notices.length, 1);
  h.add(); h.finishRead(); await tick(); assert.equal(h.attachments.snapshot().items.length, 1);
});

test('a late recovery cannot replace a queue edit restored into the composer', async () => {
  const loading = deferred(), storage = memoryStorage(); storage.load = () => loading.promise;
  const h = harness(storage), edited = image('edited');
  h.attachments.restore({ scope: 'thread-a', items: [edited] });
  loading.resolve([{ scope: 'thread-a', items: [image('old')] }, { scope: 'thread-b', items: [image('other')] }]); await tick();
  assert.deepEqual(plain(h.attachments.snapshot().items), [edited]);
  const reloaded = harness(storage); storage.load = async () => plain(storage.value); await tick();
  assert.deepEqual(storage.value.find(draft => draft.scope === 'thread-a').items, [edited]);
  assert.equal(h.attachments.snapshot('thread-b').items[0].id, 'other');
  assert.equal(reloaded.attachments.snapshot().items[0].id, 'edited');
});

test('confirmation during recovery removes only the submitted image IDs from saved drafts', async () => {
  const loading = deferred(), storage = memoryStorage(); storage.load = () => loading.promise;
  const h = harness(storage), sent = image('sent'), later = image('later');
  h.attachments.clear({ items: [sent] });
  loading.resolve([{ scope: 'thread-a', items: [sent, later] }, { scope: 'thread-b', items: [sent] }]); await tick();
  assert.deepEqual(plain(h.attachments.snapshot().items), [later]); assert.equal(h.attachments.snapshot('thread-b').items.length, 0);
  assert.deepEqual(storage.value, [{ scope: 'thread-a', items: [later] }]);
});

test('first send migration and confirmation keep later images in both draft scopes', async () => {
  const sent = image('sent'), later = image('later');
  const h = harness(memoryStorage([{ scope: 'project:/workspace', items: [sent] }])); await tick();
  h.attachments.carry('project:/workspace', 'thread-new');
  const submitted = h.attachments.snapshot('thread-new');
  h.attachments.restore({ scope: 'project:/workspace', items: [sent, later] });
  h.attachments.clear(submitted); await tick();
  assert.deepEqual(h.storage.value, [{ scope: 'project:/workspace', items: [later] }]);
  h.attachments.carry('project:/workspace', 'thread-new', { move: true }); await tick();
  assert.deepEqual(h.storage.value, [{ scope: 'thread-new', items: [later] }]);
});

test('serialized saving finishes with the newest remove and restore, including an empty draft', async () => {
  const saved = deferred(), storage = memoryStorage(); let calls = 0;
  storage.save = async value => { if (++calls === 1) await saved.promise; storage.value = plain(value); };
  const h = harness(storage); await tick();
  h.attachments.restore({ scope: 'thread-a', items: [image('first')] }); await tick();
  h.attachments.restore({ scope: 'thread-a', items: [image('latest')] }); h.remove();
  assert.equal(h.leave(), true); assert.equal(h.attachments.hasImages(), false);
  saved.resolve(); await tick();
  assert.deepEqual(storage.value, []); assert.equal(h.leave(), false); assert.equal(calls, 2);
  const reloaded = harness(storage); await tick(); assert.equal(reloaded.attachments.hasImages(), false);
});

test('per-image limits still reject unsupported, oversized and excess pictures after reload', async () => {
  const values = Array.from({ length: 9 }, (_, index) => image(String(index)));
  const h = harness(memoryStorage([{ scope: 'thread-a', items: values }])); await tick();
  assert.equal(h.attachments.pending(), true); assert.equal(h.attachments.snapshot().items.length, 8); assert.equal(h.leave(), true);
  h.attachments.restore({ scope: 'thread-a', items: [{ ...image(), size: 6 * 1024 * 1024 }] });
  assert.equal(h.attachments.snapshot().items.length, 0);
  h.attachments.restore({ scope: 'thread-a', items: [{ ...image(), type: 'image/svg+xml' }] });
  assert.equal(h.attachments.snapshot().items.length, 0);
});
