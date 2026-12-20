import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadTypescript } from './load-typescript.mjs';
const api = await loadTypescript('../src/api/backend.ts');
const { translateUI } = await loadTypescript('../src/utils/ui.ts');
const signal = new AbortController().signal;
const ok = data => ({ ok: true, json: async () => ({ success: true, data }) });

test('artist members carry valid solo domain IDs without confusing them with member or content IDs', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const u = new URL(url); calls.push(u);
    if (u.pathname.endsWith('/members')) return ok([
      { memberId: 501, name: 'BAEKHYUN', soloArtistId: 71 },
      ...[null, undefined, 0, -2, '72'].map((soloArtistId, i) => ({ memberId: 502 + i, name: `Other ${i}`, soloArtistId })),
    ]);
    if (u.pathname.endsWith('/songs')) return ok([]);
    return ok({ artistId: 23, contentId: 90023, name: 'EXO', isGroup: true });
  });
  const result = await api.fetchSearchDetail({ resultType: 'ARTIST', domainId: 23, contentId: 90023 }, 'ja', signal);
  assert.equal(result.isGroup, true);
  assert.equal(result.id, 'artist-23');
  assert.equal(result.contentId, 90023);
  assert.equal(result.members[0].soloArtistId, 71);
  assert.ok(result.members.slice(1).every(member => member.soloArtistId === undefined));
  assert.ok(calls.every(url => url.searchParams.get('lang') === 'ja'));
});

test('solo profiles retain explicit group status and do not fetch a group member roster', async t => {
  const paths = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const path = new URL(url).pathname; paths.push(path);
    return ok(path.endsWith('/songs') ? [] : { artistId: 71, contentId: 90071, name: 'BAEKHYUN', isGroup: false });
  });
  const result = await api.fetchSearchDetail({ resultType: 'ARTIST', domainId: 71, contentId: 90071 }, 'en', signal);
  assert.equal(result.isGroup, false);
  assert.deepEqual(result.members, []);
  assert.deepEqual(paths, ['/api/v1/artists/71', '/api/v1/artists/71/songs']);
});

test('original groups use artist IDs and lang, preserving server order and former flags', async t => {
  const groups = [
    { artistId: 47, name: 'Wonder Girls', repImgUrl: null, memberName: 'HyunA', isFormer: true },
    { artistId: 52, name: '4MINUTE', repImgUrl: 'https://example.com/photo.png', memberName: 'HyunA', isFormer: false },
  ];
  for (const lang of ['en', 'zh', 'ja']) {
    t.mock.method(globalThis, 'fetch', async url => {
      const u = new URL(url);
      assert.equal(u.pathname, '/api/v1/artists/77/groups');
      assert.equal(u.searchParams.get('lang'), lang);
      return ok(groups);
    });
    assert.deepEqual(await api.fetchArtistGroups(77, lang, signal), groups);
  }
  assert.notEqual(translateUI('Original groups', 'zh'), 'Original groups');
  assert.notEqual(translateUI('Former member', 'ja'), 'Former member');
});

test('an original solo artist has an empty group list; invalid IDs and failed responses remain errors', async t => {
  t.mock.method(globalThis, 'fetch', async () => ok([]));
  assert.deepEqual(await api.fetchArtistGroups(31, 'en', signal), []);
  for (const id of [0, -1, NaN, 1.2]) await assert.rejects(api.fetchArtistGroups(id, 'en', signal), /Invalid artist ID/);
  for (const value of [null, {}, [{ artistId: -1, name: 'Bad' }], [{ artistId: 1, name: '' }], [{ artistId: 1, name: 'Group', isFormer: 'false' }]]) {
    t.mock.method(globalThis, 'fetch', async () => ok(value));
    await assert.rejects(api.fetchArtistGroups(71, 'en', signal), /Invalid artist groups/);
  }
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false, status: 404, statusText: 'Not found' }));
  await assert.rejects(api.fetchArtistGroups(71, 'en', signal), error => error.status === 404);
});

test('group queries honor cancellation before issuing a request', async t => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => { calls++; return ok([]); });
  const controller = new AbortController(); controller.abort();
  await assert.rejects(api.fetchArtistGroups(71, 'en', controller.signal));
  assert.equal(calls, 0);
});
