import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const api = await loadTypescript('../src/api/backend.ts');
const signal = new AbortController().signal;
const ok = data => ({ ok: true, json: async () => ({ success: true, data }) });

// 음식 분류 버튼은 type=FOOD 로 검색을 요청한다
test('food search filter requests type=FOOD with the current language', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    const requested = new URL(url);
    assert.equal(requested.pathname, '/api/v1/search');
    assert.equal(requested.searchParams.get('type'), 'FOOD');
    assert.equal(requested.searchParams.get('lang'), 'zh');
    return ok({ content: [], number: 0, totalPages: 0, totalElements: 0 });
  });
  await api.searchContent('拌饭', 'zh', 'FOOD', 0, signal);
});

// 음식 검색 결과를 누르면 노래가 아니라 음식 상세 API 로 연다
test('food search result opens the food detail instead of a song', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(new URL(url).pathname);
    return ok({ foodId: 17301, name: 'Bibimbap', imageUrl: null, description: 'Mixed rice', category: 'RICE' });
  });
  const food = await api.fetchSearchDetail({ resultType: 'FOOD', subtype: 'RICE', domainId: 17301, contentId: 17301, title: 'Bibimbap', subtitle: 'Rice & Porridge', imageUrl: null }, 'en', signal);
  assert.deepEqual(calls, ['/api/v1/foods/17301']);
  assert.equal(food.kind, 'food');
  assert.equal(food.id, 'food-17301');
});
