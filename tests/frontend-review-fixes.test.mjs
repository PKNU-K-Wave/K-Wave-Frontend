import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const { withRequestDeadline, CATALOG_TIMEOUT_MS } = await loadTypescript('../src/api/requestDeadline.ts');
const api = await loadTypescript('../src/api/backend.ts');
const ok = data => ({ ok: true, json: async () => ({ success: true, data }) });
const paged = content => ({ content, number: 0, totalPages: 1, totalElements: content.length });

test('catalog deadlines abort stalled operations with a finite timeout', async () => {
  assert.equal(CATALOG_TIMEOUT_MS, 15000);
  await assert.rejects(withRequestDeadline(signal => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }), undefined, 10), { name: 'TimeoutError' });
});

test('caller cancellation is preserved and an already-cancelled request never starts', async () => {
  const controller = new AbortController();
  controller.abort();
  let called = false;
  await assert.rejects(withRequestDeadline(async () => { called = true; }, controller.signal), { name: 'AbortError' });
  assert.equal(called, false);
  const active = new AbortController();
  const pending = withRequestDeadline(signal => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  }), active.signal);
  active.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('completed requests release their deadline and do not abort afterwards', async () => {
  let requestSignal;
  assert.equal(await withRequestDeadline(async signal => { requestSignal = signal; return 'done'; }, undefined, 10), 'done');
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(requestSignal.aborted, false);
});

test('home songs and artists carry the selected language for every displayed catalog request', async t => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const u = new URL(url);
    assert.ok(options.signal instanceof AbortSignal);
    const artist = u.pathname.endsWith('/artists');
    if(u.searchParams.get('size') === '1') return ok(paged([{ lastfmListeners: 10 }]));
    seen.push([u.pathname, u.searchParams.get('lang')]);
    return ok(paged([artist ? { artistId: 77, contentId: 177, name: '中文艺人', isGroup: true } : { songId: 22, contentId: 222, title: '中文歌曲' }]));
  });
  const data = await api.fetchKPopContent(new AbortController().signal, 'zh');
  assert.deepEqual(seen, [['/api/v1/artists', 'zh'], ['/api/v1/songs', 'zh']]);
  assert.equal(data.idols[0].title, '中文艺人');
  assert.equal(data.songs[0].title, '中文歌曲');
});

test('song detail artist lookup and artist song lists preserve the current language', async t => {
  const seen = [];
  t.mock.method(globalThis, 'fetch', async url => {
    const u = new URL(url); seen.push([u.pathname, u.searchParams.get('lang')]);
    if (u.pathname === '/api/v1/songs/22') return ok({ songId: 22, title: 'Song', artistId: 77 });
    if (u.pathname.endsWith('/songs')) return ok([]);
    return ok({ artistId: 77, name: '日本語の名前', isGroup: false });
  });
  await api.fetchSearchDetail({ resultType: 'SONG', domainId: 22 }, 'ja', new AbortController().signal);
  await api.fetchSearchDetail({ resultType: 'ARTIST', domainId: 77 }, 'ja', new AbortController().signal);
  assert.deepEqual(seen, [['/api/v1/songs/22','ja'],['/api/v1/artists/77','ja'],['/api/v1/artists/77','ja'],['/api/v1/artists/77/songs','ja']]);
});

test('food personal picks use the existing authenticated me endpoint and open exact food identities', async t => {
  const seen=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    const u=new URL(url);seen.push(u.pathname);
    assert.equal(u.searchParams.get('lang'),'ja');
    if(u.pathname==='/api/v1/recommendations/me'){
      assert.equal(u.searchParams.get('type'),'food');
      assert.equal(options.headers.get('Authorization'),'Bearer account-token');
      return ok(paged([35,34].map(contentId=>({contentId,type:'food',title:`Food ${contentId}`,genres:['RICE'],reason:'FROM_VIDEO',reasonGenre:null}))));
    }
    assert.equal(u.pathname,'/api/v1/foods/35');
    return ok({foodId:35,name:'Japanese food name',categoryCode:'RICE',categoryName:'Rice'});
  });
  const picks=await api.fetchPersonalRecommendations('food','ja','account-token',new AbortController().signal);
  const cards=picks.map(api.personalPickToContent);
  assert.deepEqual(cards.map(card=>card.id),['food-35','food-34']);
  assert.equal(cards[0].contentId,35);
  assert.equal(cards[0].kind,'food');
  assert.equal((await api.fetchContentDetail(cards[0],'ja',new AbortController().signal)).id,'food-35');
  assert.deepEqual(seen,['/api/v1/recommendations/me','/api/v1/foods/35']);
});

test('group member and song requests use the same language as the artist profile', async t => {
  const seen=[];
  t.mock.method(globalThis,'fetch',async url=>{
    const u=new URL(url);seen.push([u.pathname,u.searchParams.get('lang')]);
    if(u.pathname.endsWith('/members')||u.pathname.endsWith('/songs'))return ok([]);
    return ok({artistId:77,name:'中文组合',isGroup:true});
  });
  await api.fetchSearchDetail({resultType:'ARTIST',domainId:77},'zh',new AbortController().signal);
  assert.deepEqual(seen,[['/api/v1/artists/77','zh'],['/api/v1/artists/77/members','zh'],['/api/v1/artists/77/songs','zh']]);
});
