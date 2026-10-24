import assert from 'node:assert/strict';
import fs, { mkdir, mkdtemp, rename, rm, symlink, truncate, writeFile } from 'node:fs/promises';
import { syncBuiltinESMExports } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { projectSkillsEntry, readSkillDocument, readSkillIcon } from '../lib/skills.mjs';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'agents-skills-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const directory = join(root, 'skill');
  await mkdir(directory);
  const skill = { name: 'fixture-skill', path: join(directory, 'SKILL.md'), description: 'Fixture', scope: 'user', enabled: true };
  await writeFile(skill.path, '# Fixture 技能\n');
  return { root, directory, skill };
}

function mockBuiltin(t, name, replacement) {
  t.mock.method(fs, name, replacement);
  syncBuiltinESMExports();
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports(); });
}

test('skills metadata projects only page fields, declared bitmap variants, and scanner errors', () => {
  const projected = projectSkillsEntry({ cwd: '/project', privateExtra: 'scope-private', skills: [{
    name: 'plugin:fixture', path: '/skills/fixture/SKILL.md', scope: 'admin', enabled: false, description: 'Description',
    shortDescription: 'Legacy short', pluginId: 'plugin-id', dependencies: { tools: [{ command: 'credential-canary' }] },
    interface: { displayName: 'Display', shortDescription: 'Short', defaultPrompt: '$plugin:fixture', brandColor: '#123456',
      iconSmall: '/skills/fixture/icon.PNG', iconLarge: '/skills/fixture/icon.svg', iconLargeUrl: 'https://private.example/token',
      unknown: 'interface-private' },
  }], errors: [{ path: '/skills/broken/SKILL.md', message: 'Invalid frontmatter', privateExtra: 'error-private' }] });
  assert.deepEqual(projected, { cwd: '/project', skills: [{ name: 'plugin:fixture', path: '/skills/fixture/SKILL.md', scope: 'admin',
    enabled: false, description: 'Description', shortDescription: 'Legacy short', pluginId: 'plugin-id',
    interface: { displayName: 'Display', shortDescription: 'Short', defaultPrompt: '$plugin:fixture', brandColor: '#123456' }, icons: ['small'] }],
  errors: [{ path: '/skills/broken/SKILL.md', message: 'Invalid frontmatter' }] });
  assert.equal(/credential-canary|private|token/.test(JSON.stringify(projected)), false);
  assert.deepEqual(projectSkillsEntry({ cwd: '/project', skills: [{ name: 'plain', path: 'skill://catalog/plain', scope: 'system',
    enabled: true, description: 'Plain' }], errors: [] }).skills[0], { name: 'plain', path: 'skill://catalog/plain', scope: 'system',
    enabled: true, description: 'Plain', shortDescription: null, pluginId: null, interface: null, icons: [] });
});

test('malformed native skill fields and object errors fail without serializing their contents', () => {
  const base = { cwd: '/project', skills: [{ name: 'plain', path: '/SKILL.md', scope: 'repo', enabled: true, description: 'Plain' }], errors: [] };
  for (const entry of [{ ...base, skills: null }, { ...base, errors: [{ path: '/bad', message: { secret: 'private-canary' } }] },
    { ...base, skills: [{ ...base.skills[0], enabled: 'true' }] },
    { ...base, skills: [{ ...base.skills[0], interface: { displayName: { secret: 'private-canary' } } }] }]) {
    assert.throws(() => projectSkillsEntry(entry), cause => cause.status === 502 && cause.code === 'SKILLS_PROTOCOL_INVALID'
      && !cause.message.includes('private-canary'));
  }
});

test('selected Markdown preserves its full UTF-8 content and stable skill-directory aliases', async t => {
  const h = await fixture(t);
  const markdown = '\ufeff---\nname: fixture\n---\n# 技能\n';
  await writeFile(h.skill.path, markdown);
  assert.equal(await readSkillDocument(h.skill), markdown);
  const alias = join(h.root, 'alias');
  await symlink(h.directory, alias, 'dir');
  assert.equal(await readSkillDocument({ ...h.skill, path: join(alias, 'SKILL.md') }), markdown);
  const inside = join(h.directory, 'content.md');
  await rename(h.skill.path, inside);
  await symlink(inside, h.skill.path);
  assert.equal(await readSkillDocument(h.skill), markdown);
});

test('Markdown only permits the selected local SKILL.md and rejects external links or missing files', async t => {
  const h = await fixture(t);
  const outside = join(h.root, 'private.md');
  await writeFile(outside, 'private-canary');
  await rm(h.skill.path);
  await symlink(outside, h.skill.path);
  await assert.rejects(readSkillDocument(h.skill), { status: 403, code: 'SKILL_FILE_FORBIDDEN' });
  for (const path of [outside, h.directory, 'relative/SKILL.md', 'skill://catalog/SKILL.md', 'https://example.invalid/SKILL.md']) {
    await assert.rejects(readSkillDocument({ ...h.skill, path }), { status: 415, code: 'SKILL_PREVIEW_UNSUPPORTED' });
  }
  await rm(h.skill.path);
  await assert.rejects(readSkillDocument(h.skill), { status: 404, code: 'SKILL_FILE_NOT_FOUND' });
  await mkdir(h.skill.path);
  await assert.rejects(readSkillDocument(h.skill), { status: 415, code: 'SKILL_PREVIEW_UNSUPPORTED' });
});

test('Markdown bounds bytes and rejects binary or invalid UTF-8 instead of returning partial text', async t => {
  const h = await fixture(t);
  await writeFile(h.skill.path, 'a'.repeat(512 * 1024));
  assert.equal((await readSkillDocument(h.skill)).length, 512 * 1024);
  await truncate(h.skill.path, 512 * 1024 + 1);
  await assert.rejects(readSkillDocument(h.skill), { status: 413, code: 'SKILL_FILE_TOO_LARGE' });
  for (const content of [Buffer.from([65, 0, 66]), Buffer.from([0xff, 0xfe])]) {
    await writeFile(h.skill.path, content);
    await assert.rejects(readSkillDocument(h.skill), { status: 415, code: 'SKILL_PREVIEW_UNSUPPORTED' });
  }
});

test('icons read only the selected declared local bitmap, validate its signature, and bound its size', async t => {
  const h = await fixture(t);
  const path = join(h.directory, 'icon.png');
  await writeFile(path, png);
  const skill = { ...h.skill, interface: { iconSmall: path } };
  assert.deepEqual(await readSkillIcon(skill), { mime: 'image/png', content: png });
  for (const [extension, bytes, mime] of [['jpg', Buffer.from('ffd8ffe0', 'hex'), 'image/jpeg'],
    ['gif', Buffer.from('GIF89a'), 'image/gif'], ['webp', Buffer.from('524946460400000057454250', 'hex'), 'image/webp']]) {
    const icon = join(h.directory, `icon.${extension}`);
    await writeFile(icon, bytes);
    assert.deepEqual(await readSkillIcon({ ...h.skill, interface: { iconLarge: icon } }, 'large'), { mime, content: bytes });
  }
  await writeFile(path, 'private-canary');
  await assert.rejects(readSkillIcon(skill), { status: 415, code: 'SKILL_PREVIEW_UNSUPPORTED' });
  await truncate(path, 10 * 1024 * 1024 + 1);
  await assert.rejects(readSkillIcon(skill), { status: 413, code: 'SKILL_FILE_TOO_LARGE' });
  for (const value of [undefined, './icon.png', 'https://example.invalid/icon.png', join(h.directory, 'icon.svg')]) {
    await assert.rejects(readSkillIcon({ ...h.skill, interface: { iconSmall: value } }), { status: 415, code: 'SKILL_PREVIEW_UNSUPPORTED' });
  }
  for (const size of ['', 'other']) await assert.rejects(readSkillIcon(skill, size), { status: 400, code: 'SKILL_INPUT_INVALID' });
  const external = join(h.root, 'external.png');
  await writeFile(external, png);
  await assert.rejects(readSkillIcon({ ...h.skill, interface: { iconSmall: external } }), { status: 403, code: 'SKILL_FILE_FORBIDDEN' });
  await rm(path);
  await symlink(external, path);
  await assert.rejects(readSkillIcon(skill), { status: 403, code: 'SKILL_FILE_FORBIDDEN' });
});

test('file replacement and a final symlink between authorization and open never return substituted bytes', async t => {
  for (const replacement of ['regular-file', 'symlink']) await t.test(replacement, async t => {
    const h = await fixture(t);
    const external = join(h.root, 'external.md');
    await writeFile(external, 'private-canary');
    const originalOpen = fs.open;
    let intercepted = false;
    mockBuiltin(t, 'open', async (path, ...args) => {
      if (path === h.skill.path && !intercepted) {
        intercepted = true;
        await rename(path, join(h.directory, 'previous.md'));
        if (replacement === 'symlink') await symlink(external, path);
        else await writeFile(path, 'substituted-canary');
      }
      return originalOpen(path, ...args);
    });
    await assert.rejects(readSkillDocument(h.skill), { status: replacement === 'symlink' ? 403 : 409 });
    assert.equal(intercepted, true);
  });
});

test('fd verification rejects a replaced parent even when path stat and the opened inode agree', async t => {
  const h = await fixture(t);
  const external = join(h.root, 'external');
  await mkdir(external);
  await writeFile(join(external, 'SKILL.md'), 'private-canary');
  const originalStat = fs.stat;
  let intercepted = false;
  mockBuiltin(t, 'stat', async (path, ...args) => {
    if (path === h.skill.path && !intercepted) {
      intercepted = true;
      await rename(h.directory, join(h.root, 'previous-skill'));
      await symlink(external, h.directory, 'dir');
    }
    return originalStat(path, ...args);
  });
  await assert.rejects(readSkillDocument(h.skill), { status: 409, code: 'SKILLS_STALE' });
  assert.equal(intercepted, true);
});

test('growth after open is still bounded and missing fd verification never falls back to unchecked reads', async t => {
  await t.test('growth', async t => {
    const h = await fixture(t);
    const originalOpen = fs.open;
    let intercepted = false;
    mockBuiltin(t, 'open', async (...args) => {
      const handle = await originalOpen(...args);
      const originalRead = handle.read.bind(handle);
      t.mock.method(handle, 'read', async (...readArgs) => {
        if (!intercepted) { intercepted = true; await writeFile(h.skill.path, 'x'.repeat(512 * 1024 + 1)); }
        return originalRead(...readArgs);
      });
      return handle;
    });
    await assert.rejects(readSkillDocument(h.skill), { status: 413, code: 'SKILL_FILE_TOO_LARGE' });
    assert.equal(intercepted, true);
  });
  await t.test('verification-unavailable', async t => {
    const h = await fixture(t);
    mockBuiltin(t, 'readlink', async () => { throw Object.assign(new Error('private-canary'), { code: 'EACCES' }); });
    await assert.rejects(readSkillDocument(h.skill), cause => cause.status === 501 && cause.code === 'SKILL_FILE_VERIFICATION_UNAVAILABLE'
      && !cause.message.includes('private-canary'));
  });
});
