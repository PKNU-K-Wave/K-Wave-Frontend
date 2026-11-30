import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const api = await loadTypescript('../src/api/backend.ts');
const { foodSceneLinks } = await loadTypescript('../src/utils/foodScenes.ts');
const signal = new AbortController().signal;
const ok = data => ({ ok: true, json: async () => ({ success: true, data }) });

test('video food links preserve API identities and localized scene rather than using CSV ids', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).searchParams.get('lang'), 'en');
    return ok({ contentId: 541, type: 'MOVIE', title: 'Parasite', foods: [{ foodId: 30039, contentId: 30039, name: 'Jjapaguri', nameKo: '짜파구리', scene: 'A &amp; B<br>cook Jjapaguri.', sceneLanguage: 'en', imageUrl: null }] });
  });
  const video = await api.fetchVideoDetailContent(541, 'en', signal);
  const [link] = foodSceneLinks(video);
  assert.equal(link.target.id, 'food-30039');
  assert.equal(link.target.contentId, 30039);
  assert.equal(link.target.title, 'Jjapaguri');
  assert.equal(link.target.description, '');
  assert.equal(link.scene, 'A & B\ncook Jjapaguri.');
  assert.equal(link.language, 'en');
});

test('food detail retains linked films in backend order and opens video content IDs', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(new URL(url).pathname, '/api/v1/foods/30039');
    assert.equal(new URL(url).searchParams.get('lang'), 'ja');
    return ok({ foodId: 30039, name: 'チャパグリ', videos: [{ contentId: 541, type: 'MOVIE', title: 'パラサイト', year: 2019, posterThumbUrl: null, scene: '韓牛を入れるシーン。', sceneLanguage: 'ja' }, { contentId: 542, type: 'DRAMA', title: 'Drama', scene: '한국어 원문', sceneLanguage: 'ko' }] });
  });
  const food = await api.fetchContentDetail({ id: 'food-30039', kind: 'food' }, 'ja', signal);
  const links = foodSceneLinks(food);
  assert.deepEqual(links.map(link => link.target.id), ['video-541','video-542']);
  assert.equal(links[0].target.kind, 'movie');
  assert.equal(links[1].target.kind, 'drama');
  assert.equal(links[0].target.year, 2019);
  assert.equal(links[1].language, 'ko');
});

test('old responses and unlinked content do not invent food relationships', async t => {
  t.mock.method(globalThis, 'fetch', async () => ok({ contentId: 1, type: 'MOVIE', title: 'Unlinked' }));
  const video = await api.fetchVideoDetailContent(1, 'en', signal);
  assert.deepEqual(foodSceneLinks(video), []);
  assert.deepEqual(foodSceneLinks({ kind: 'food' }), []);
});

test('invalid and duplicate links are excluded without mixing foods into related videos or OSTs', async t => {
  t.mock.method(globalThis, 'fetch', async () => ok({ contentId: 1, type: 'MOVIE', title: 'Title', relatedCount: 0, ostCount: 0, foods: [
    null, { foodId: 'F039', contentId: 39, name: 'CSV id is not a route' }, { foodId: 2, contentId: 2, name: 'Food' }, { foodId: 2, contentId: 2, name: 'Food' }, { foodId: 0, contentId: 0, name: 'Invalid' },
  ] }));
  const video = await api.fetchVideoDetailContent(1, 'en', signal);
  assert.equal(foodSceneLinks(video).length, 1);
  assert.deepEqual(video.connectedItems, []);
  assert.deepEqual(video.ostIds, []);
  assert.equal(video.relatedCount, 0);
});
