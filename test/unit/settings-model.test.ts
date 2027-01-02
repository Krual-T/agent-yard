import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  filterSettingsCategories, parseSettingsRoute, SETTINGS_CATEGORIES,
} from '../../packages/web-ui/src/features/settings/settings-model.ts';

const sections = [
  'general-settings', 'appearance', 'agent', 'personalization', 'pets', 'keyboard-shortcuts', 'archived-chats',
  'plugins-settings', 'computer-use', 'browser-use', 'feishu', 'codeup', 'network', 'hooks-settings',
  'connections', 'git-settings', 'local-environments', 'worktrees',
];

test('settings index ignores query and hash; aliases and unknown slugs remain detail routes', () => {
  for (const route of ['/settings', '/settings/', '/settings?x=1', '/settings/#general']) {
    assert.deepEqual(parseSettingsRoute(route), { section: 'general-settings', isIndexRoute: true }, route);
  }
  for (const section of sections) {
    assert.deepEqual(parseSettingsRoute('/settings/' + section), { section, isIndexRoute: false }, section);
  }
  for (const route of ['/settings/general', '/settings/unknown-slug']) {
    assert.deepEqual(parseSettingsRoute(route), { section: 'general-settings', isIndexRoute: false }, route);
  }
  assert.deepEqual(parseSettingsRoute('/settings/connections/ssh'), { section: 'connections', isIndexRoute: false });
});

test('all 18 settings categories have distinct IDs and separate bilingual metadata', () => {
  assert.deepEqual(SETTINGS_CATEGORIES.map(item => item.id).sort(), [...sections].sort());
  for (const { id, label, description } of SETTINGS_CATEGORIES) {
    for (const locale of ['zh-CN', 'en-US'] as const) {
      assert.match(label[locale], /\S/, `${id} label ${locale}`);
      assert.match(description[locale], /\S/, `${id} description ${locale}`);
    }
    assert.doesNotMatch(label['zh-CN'], / \(/, id);
  }
});

test('settings search finds bilingual keywords regardless of case and trims whitespace', () => {
  const hits = (query: string) => filterSettingsCategories(SETTINGS_CATEGORIES, query).map(item => item.id);
  for (const query of ['', '  \t ']) assert.deepEqual(hits(query).sort(), [...sections].sort());
  for (const query of ['proxy', '  PrOxY  ']) {
    const ids = hits(query);
    assert.ok(ids.includes('network'), query);
    assert.ok(ids.includes('plugins-settings'), query);
  }
  assert.ok(hits('代理').includes('network'));
  for (const query of ['rollback', '回滚']) assert.ok(hits(query).includes('general-settings'), query);
  assert.ok(hits('ssh 端口').includes('connections'));
  assert.deepEqual(hits('zz-no-such-category-9821'), []);
});

test('every token must match the same supplied category, even across different fields', () => {
  const items = SETTINGS_CATEGORIES.filter(item => ['network', 'appearance', 'connections'].includes(item.id)).map((item, index) => ({
    ...item,
    label: { 'zh-CN': '主机', 'en-US': index === 1 ? 'Local' : 'SSH' },
    description: { 'zh-CN': index === 0 ? '连接' : '端口', 'en-US': 'Forwarding' },
    keywords: ['tunnel'],
  }));
  assert.deepEqual(filterSettingsCategories(items, '  sSh\t 端口 '), items.slice(2));
  assert.deepEqual(filterSettingsCategories(items, '主机 forwarding unn network'), items.filter(item => item.id === 'network'));
});
