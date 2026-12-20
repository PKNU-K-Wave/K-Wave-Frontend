import fs from 'node:fs';
import ts from 'typescript';
import assert from 'node:assert/strict';
import { test } from 'node:test';
async function moduleFrom(file) { const source=fs.readFileSync(new URL(file,import.meta.url),'utf8'); const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});return import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64')); }
const nav=await moduleFrom('../src/utils/navigation.ts');
const state=await moduleFrom('../src/utils/browserState.ts');
test('hash routes round-trip Unicode queries and stable detail identifiers',()=>{
  const route={view:'search',query:'기생충 & romance',detail:'video-419',contentId:419};
  assert.deepEqual(nav.readRoute(nav.routeHash(route)),route);
  assert.equal(nav.readRoute('#/for-you').view,'recommendations');
  assert.equal(nav.readRoute('#/unknown').view,'home');
  assert.equal(nav.readRoute('#/video?detail=javascript:alert(1)').detail,null);
  assert.equal(nav.readRoute('#/video?contentId=-4').contentId,undefined);
});
test('deep-link seeds preserve artist/song domain and content IDs without guessing artist content IDs',()=>{
  assert.equal(nav.detailSeed('artist-7',77).kind,'idol');
  assert.equal(nav.detailSeed('artist-7',77).contentId,77);
  assert.equal(nav.detailSeed('song-8').contentId,undefined);
  assert.equal(nav.detailSeed('video-419').contentId,419);
});

test('detail history records the original list and counts nested actor and content entries',()=>{
  const list={view:'search',query:'film',detail:null};
  const title={view:'video',query:'',detail:'video-12',contentId:12};
  const first=nav.detailHistory(title,list,null,false);
  assert.equal(first.detailDepth,1);assert.equal(first.detailOrigin,'#/search?q=film');
  const actor={...title,actorId:5};
  const second=nav.detailHistory(actor,title,first,false);
  assert.equal(second.detailDepth,2);
  const next={...title,detail:'video-13',contentId:13};
  const third=nav.detailHistory(next,actor,second,false);
  assert.equal(third.detailDepth,3);assert.equal(third.detailOrigin,first.detailOrigin);
  assert.equal(nav.detailHistory(next,actor,second,true).detailDepth,2);
  assert.equal(nav.readDetailHistory(next,third).origin.view,'search');
  assert.equal(nav.readDetailHistory(next,third).origin.query,'film');
});

test('direct links and untrusted legacy history never assume a previous app entry',()=>{
  const title={view:'timeline',query:'',year:2019,detail:'video-12',contentId:12};
  for(const state of [null,{}, {kwave:true,detailEntry:true}, {kwave:true,detailEntry:true,detailDepth:-1,detailOrigin:'#/'}])assert.equal(nav.readDetailHistory(title,state).depth,0);
  const child=nav.detailHistory({...title,detail:'video-13'},title,null,false);
  assert.equal(child.detailDepth,1);
  assert.equal(child.detailOrigin,'#/time-machine?year=2019');
  const closed=nav.withoutDetail({...title,actorId:5});
  assert.equal(closed.actorId,undefined);assert.equal(closed.detail,null);assert.equal(closed.year,2019);
  assert.equal(nav.detailHistory(closed,title,child,true).detailDepth,0);
});

test('actor subviews round trip only inside video details',()=>{
  const route={view:'video',query:'',detail:'video-12',contentId:12,actorId:5};
  assert.deepEqual(nav.readRoute(nav.routeHash(route)),route);
  assert.equal(nav.readRoute('#/video?actorId=5').actorId,undefined);
  assert.equal(nav.readRoute('#/video?detail=video-12&actorId=-5').actorId,undefined);
  assert.equal(nav.readRoute('#/kpop?detail=song-12&actorId=5').actorId,undefined);
});

test('a child opened from a copied detail link has a previous detail even at depth one',()=>{
  const first={view:'kpop',query:'',detail:'artist-23'};
  const solo={...first,detail:'artist-71'};
  assert.equal(nav.hasPreviousDetail(first,null),false);
  const child=nav.detailHistory(solo,first,null,false);
  assert.equal(child.detailDepth,1);
  assert.equal(nav.hasPreviousDetail(solo,child),true);
  assert.equal(nav.hasPreviousDetail(solo,nav.detailHistory(solo,solo,child,true)),true);
  const list={...first,detail:null};
  const fromList=nav.detailHistory(first,list,null,false);
  assert.equal(nav.hasPreviousDetail(first,fromList),false);
  assert.equal(nav.hasPreviousDetail(solo,nav.detailHistory(solo,first,fromList,false)),true);
  assert.equal(nav.hasPreviousDetail(solo,{detailPrevious:true}),false);
  assert.equal(nav.hasPreviousDetail(list,child),false);
});
test('optional session storage rejects malformed and incompatible persisted state',()=>{
  const data=new Map();globalThis.sessionStorage={getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
  state.writeState('page',3);assert.equal(state.readState('page',0),3);
  data.set('kwave:page','-1');assert.equal(state.readState('page',0),0);
  data.set('kwave:filters','{"sort":4}');assert.deepEqual(state.readState('filters',{sort:'voteCount'}),{sort:'voteCount'});
  data.set('kwave:recent','["Movie",{"bad":true}]');assert.deepEqual(state.readState('recent',[]),['Movie']);
  data.set('kwave:page','{bad');assert.equal(state.readState('page',0),0);
  globalThis.sessionStorage={getItem(){throw Error('disabled');},setItem(){throw Error('disabled');}};
  assert.equal(state.readState('page',0),0);assert.doesNotThrow(()=>state.writeState('page',3));
});
