import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const api = await loadTypescript('../src/api/backend.ts');
const video = (extra = {}) => ({ contentId: 100, type: 'DRAMA', title: "Don't Dare to Dream", year: 2016, posterUrl: 'https://x/p.jpg', posterThumbUrl: 'https://x/t.jpg', ...extra });

test('ost connections become openable video cards and artist ost links', () => {
  const result = api.mapSongOstConnections({
    ostOf: [video()],
    artistOsts: [{ songId: 2, contentId: 71, title: 'Filling My Heart', albumImgUrl: 'https://x/a.jpg', video: video({ contentId: 200, type: 'MOVIE', title: 'A Love Other Than Yours', year: 2026 }) }],
  });
  assert.equal(result.ostOf[0].id, 'video-100');
  assert.equal(result.ostOf[0].contentId, 100);
  assert.equal(result.ostOf[0].kind, 'drama');
  assert.equal(result.ostOf[0].imageUrl, 'https://x/t.jpg');
  assert.equal(result.artistOsts[0].songTitle, 'Filling My Heart');
  assert.equal(result.artistOsts[0].video.id, 'video-200');
  assert.equal(result.artistOsts[0].video.kind, 'movie');
});

test('empty or missing ost connections give empty lists', () => {
  assert.deepEqual(api.mapSongOstConnections(null), { ostOf: [], artistOsts: [] });
  assert.deepEqual(api.mapSongOstConnections({ ostOf: null, artistOsts: null }), { ostOf: [], artistOsts: [] });
});

test('rows with bad ids, titles or types are dropped', () => {
  const result = api.mapSongOstConnections({
    ostOf: [video({ contentId: 0 }), video({ title: ' ' }), video({ type: 'SONG' }), null, video({ contentId: 101 })],
    artistOsts: [{ songId: -1, contentId: 71, title: 'x', video: video() }, { songId: 3, contentId: 72, title: 'ok', video: video({ contentId: 1.5 }) }, { songId: 4, contentId: 73, title: 'ok', albumImgUrl: null, video: video() }],
  });
  assert.deepEqual(result.ostOf.map(item => item.contentId), [101]);
  assert.deepEqual(result.artistOsts.map(item => item.songId), [4]);
  assert.equal(result.artistOsts[0].albumImgUrl, '');
});

test('ost connections request uses the song id and language', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.match(String(url), /\/api\/v1\/songs\/13527\/ost-connections\?lang=ja$/);
    return { ok: true, json: async () => ({ success: true, data: { ostOf: [video()], artistOsts: [] } }) };
  });
  const result = await api.fetchSongOstConnections(13527, 'ja', new AbortController().signal);
  assert.equal(result.ostOf.length, 1);
});
