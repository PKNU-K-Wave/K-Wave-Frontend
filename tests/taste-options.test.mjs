import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const api = await loadTypescript('../src/api/tastePreferences.ts');
const { isTasteSelected, toggleTasteOption } = await loadTypescript('../src/utils/tasteOptions.ts');
const { normalizePreferenceCategory } = await loadTypescript('../src/utils/recommendations.ts');
const signal = new AbortController().signal;
const ok = data => ({ ok: true, json: async () => ({ success: true, data }) });

test('video tastes use real genre codes and translated saved names map to the same option', async t => {
  const names = { en: 'Action', zh: '动作', ja: 'アクション', ko: '액션' };
  t.mock.method(globalThis, 'fetch', async url => {
    const u = new URL(url);
    assert.equal(u.pathname, '/api/v1/videos/genres');
    assert.equal(u.searchParams.has('type'), false);
    return ok([{ code: 'ACTION', name: names[u.searchParams.get('lang')], count: 10 }, { code: 'EMPTY', name: 'Empty', count: 0 }]);
  });
  const [option] = await api.fetchTasteOptions(['movie', 'drama'], 'zh', signal);
  assert.equal(option.value, 'ACTION');
  assert.equal(option.label, '动作');
  for (const name of ['ACTION', ...Object.values(names)]) assert.equal(isTasteSelected([name], option), true);
  const preference = { categories: ['movie', 'drama'], tags: ['Action', '액션'] };
  assert.deepEqual(toggleTasteOption(preference, option).tags, []);
  assert.deepEqual(toggleTasteOption({ ...preference, tags: [] }, option).tags, ['ACTION']);
});

test('food tastes come from nonempty live food categories, never invented cooking labels', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    const u = new URL(url);
    assert.equal(u.pathname, '/api/v1/foods/categories');
    assert.equal(u.searchParams.get('lang'), 'ja');
    return ok([{ code: 'RICE', name: 'ご飯', foodCount: 20 }, { code: 'EMPTY', name: 'Empty', foodCount: 0 }]);
  });
  assert.deepEqual(await api.fetchTasteOptions(['food'], 'ja', signal), [{ value: 'RICE', label: 'ご飯', aliases: ['ご飯'] }]);
});

test('K-pop uses the supported backend tastes rather than genre or OST placeholders', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const u = new URL(url);
    assert.equal(u.pathname, '/api/v1/recommendations/tags');
    assert.equal(u.searchParams.get('categories'), 'song,idol');
    assert.equal(options.headers.get('Authorization'), 'Bearer token');
    return ok(['Group', 'Solo']);
  });
  assert.deepEqual((await api.fetchTasteOptions(['song', 'idol'], 'en', signal, 'token')).map(option => option.value), ['Group', 'Solo']);
});

test('legacy fake tastes are removed without resetting valid choices', () => {
  assert.deepEqual(normalizePreferenceCategory({ categories: ['food'], tags: ['Home Food', 'Quick', 'One Pan', 'RICE'] }).tags, ['RICE']);
  assert.deepEqual(normalizePreferenceCategory({ categories: ['song', 'idol'], tags: ['OST', 'Group', 'Solo'] }).tags, ['Group', 'Solo']);
  assert.deepEqual(normalizePreferenceCategory({ categories: ['movie', 'drama'], tags: ['OST', 'Romance'] }).tags, ['Romance']);
});

test('food preference results use actual category queries and interleave without unrelated results', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const u = new URL(url);
    assert.equal(u.searchParams.get('lang'), 'zh');
    if (u.pathname.endsWith('/categories')) return ok([{ code: 'RICE', name: 'Rice', foodCount: 20 }, { code: 'SOUP', name: 'Soup', foodCount: 5 }]);
    assert.equal(u.pathname, '/api/v1/foods');
    const category = u.searchParams.get('category'); calls.push(category);
    const base = category === 'RICE' ? 10 : 20;
    return ok({ content: [0, 1, 2].map(i => ({ foodId: base + i, name: `${category} ${i}`, categoryCode: category })), number: 0, totalPages: 1, totalElements: 3 });
  });
  const result = await api.fetchTasteRecommendations({ categories: ['food'], tags: ['RICE', 'SOUP'] }, 'zh', signal);
  assert.deepEqual(calls, ['RICE', 'SOUP']);
  assert.deepEqual(result.map(item => item.id), ['food-10', 'food-20', 'food-11', 'food-21']);
  assert.deepEqual(await api.fetchTasteRecommendations({ categories: ['food'], tags: ['Quick'] }, 'zh', signal), []);
});

test('catalog failures do not fabricate fallback tastes or recommendations', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 503, json: async () => ({ success: false }) }));
  await assert.rejects(api.fetchTasteOptions(['food'], 'en', signal));
  await assert.rejects(api.fetchTasteRecommendations({ categories: ['food'], tags: [] }, 'en', signal));
  await assert.rejects(api.fetchTasteOptions(['movie', 'drama'], 'en', signal));
});

test('video and pop preserve backend recommendation ordering and stable filter values', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const u = new URL(url);
    assert.equal(u.pathname, '/api/v1/recommendations');
    assert.equal(u.searchParams.get('tags'), 'ACTION');
    assert.equal(u.searchParams.get('lang'), 'ja');
    assert.equal(options.headers.get('Authorization'), 'Bearer token');
    return ok([8, 2].map(id => ({ id: `video-${id}`, contentType: 'movie', domainId: id, contentId: id, title: 'Pick', tags: [], reasons: [], score: 1 })));
  });
  const result = await api.fetchTasteRecommendations({ categories: ['movie', 'drama'], tags: ['ACTION'] }, 'ja', signal, 'token');
  assert.deepEqual(result.map(item => item.id), ['video-8', 'video-2']);
});
