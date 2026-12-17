import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const youtube = await loadTypescript('../src/utils/youtube.ts');
const api = await loadTypescript('../src/api/backend.ts');

// 작품 상세 응답을 흉내 내 fetchVideoDetailContent 결과를 받는다
async function detailWith(trailer) {
  const original = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ success: true, data: { contentId: 9, type: 'MOVIE', title: 'My Annoying Brother', trailer } }) });
  try { return await api.fetchVideoDetailContent(9, 'en'); } finally { globalThis.fetch = original; }
}

test('youtube urls are built from the 11 character video key', () => {
  assert.equal(youtube.youtubeThumbnailUrl('ls6_sLGtcwM'), 'https://i.ytimg.com/vi/ls6_sLGtcwM/hqdefault.jpg');
  assert.equal(youtube.youtubeEmbedUrl('ls6_sLGtcwM'), 'https://www.youtube-nocookie.com/embed/ls6_sLGtcwM?autoplay=1&rel=0&playsinline=1');
});

test('only well formed youtube keys are accepted', () => {
  assert.equal(youtube.isYoutubeKey('ls6_sLGtcwM'), true);
  for (const value of [undefined, null, '', 'short', 'ls6_sLGtcwM1', '../x/y?z=1', 'ls6 sLGtcwM']) assert.equal(youtube.isYoutubeKey(value), false);
});

test('video detail keeps the trailer from the API', async () => {
  const result = await detailWith({ youtubeKey: 'ls6_sLGtcwM', kind: 'Teaser', language: 'en', name: ' Official Teaser ' });
  assert.deepEqual(result.trailer, { youtubeKey: 'ls6_sLGtcwM', kind: 'Teaser', name: 'Official Teaser' });
});

test('video detail drops missing or unsafe trailers', async () => {
  assert.equal((await detailWith(null)).trailer, undefined);
  assert.equal((await detailWith(undefined)).trailer, undefined);
  assert.equal((await detailWith({ youtubeKey: 'javascript:alert(1)', kind: 'Trailer' })).trailer, undefined);
  assert.equal((await detailWith({ youtubeKey: 'ls6_sLGtcwM', kind: 'Clip', name: '' })).trailer.kind, 'Trailer');
});

test('trailer labels follow the page language and the video kind', async () => {
  const { trailerText } = await loadTypescript('../src/utils/trailerText.ts');
  assert.deepEqual(trailerText('en', 'Trailer'), { kind: 'Trailer', watch: 'Watch trailer', close: 'Close trailer' });
  assert.equal(trailerText('zh', 'Teaser').watch, '观看先导预告');
  assert.equal(trailerText('ja', 'Trailer').close, '予告編を閉じる');
  assert.equal(trailerText('ko', 'Trailer').watch, 'Watch trailer');
});
