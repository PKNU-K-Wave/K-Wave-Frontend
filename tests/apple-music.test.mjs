import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const { appleMusicSongUrl } = await loadTypescript('../src/utils/appleMusic.ts');
const api = await loadTypescript('../src/api/backend.ts');

test('apple music link is built from a numeric iTunes track id', () => {
  assert.equal(appleMusicSongUrl('1060455878'), 'https://music.apple.com/song/1060455878');
  assert.equal(appleMusicSongUrl(' 1060455878 '), 'https://music.apple.com/song/1060455878');
});

test('apple music link is skipped for missing or unsafe ids', () => {
  for (const value of [undefined, null, '', '   ', 'abc', '123/../x', '1'.repeat(16)]) assert.equal(appleMusicSongUrl(value), undefined);
});

test('song cards keep the iTunes track id from the API', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ success: true, data: { content: [{ songId: 5573, contentId: 8076, title: 'Super Shy', itunesTrackId: '1696007447', artistId: 1, artistName: 'NewJeans' }], number: 0, totalPages: 1, totalElements: 1 } }) }));
  const page = await api.fetchKPopPage('songs', 0, new AbortController().signal);
  assert.equal(page.content[0].itunesTrackId, '1696007447');
});
