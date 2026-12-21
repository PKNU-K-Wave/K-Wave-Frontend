import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const api = await loadTypescript('../src/api/backend.ts');

// 작품 상세 응답을 흉내 내 fetchVideoDetailContent 결과를 받는다 (#173 촬영지)
async function detailWith(filmingLocations) {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ success: true, data: { contentId: 1499, type: 'DRAMA', title: 'Guardian: The Lonely and Great God', filmingLocations } }) });
  try { return await api.fetchVideoDetailContent(1499, 'en'); } finally { globalThis.fetch = original; }
}

const farm = { name: 'Borinara Hagwon Farm', nameKo: '학원농장', region: 'Jeonbuk-do', scene: 'The first kiss scene', sceneLanguage: 'en', imageUrl: 'https://tong.visitkorea.or.kr/farm.jpg', mapUrl: 'https://www.google.com/maps/search/?api=1&query=35.37%2C126.54' };

test('video detail keeps filming locations from the API in order', async () => {
  const bookstore = { name: 'Hanmi Bookstore', nameKo: '한미서점', region: 'Incheon', scene: null, sceneLanguage: null, imageUrl: null, mapUrl: 'https://www.google.com/maps/search/?api=1&query=Hanmi' };
  assert.deepEqual((await detailWith([farm, bookstore])).filmingLocations, [farm, bookstore]);
});

test('video detail drops filming locations without a name or a safe map link', async () => {
  const result = await detailWith([farm, { ...farm, name: ' ' }, { ...farm, mapUrl: 'javascript:alert(1)' }, { ...farm, mapUrl: 'http://maps.google.com' }]);
  assert.deepEqual(result.filmingLocations, [farm]);
});

test('video detail without filming locations has an empty list', async () => {
  assert.deepEqual((await detailWith(undefined)).filmingLocations, []);
  assert.deepEqual((await detailWith(null)).filmingLocations, []);
});
