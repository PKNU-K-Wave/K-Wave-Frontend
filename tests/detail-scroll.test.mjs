import test from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const { detailScrollTop } = await loadTypescript('../src/hooks/useDetailScroll.ts');
const { detailHistory } = await loadTypescript('../src/utils/navigation.ts');

test('detail scroll positions accept bounded finite numbers and reject invalid history values', () => {
  for (const value of [0, 420, 983.5]) assert.equal(detailScrollTop({ detailScrollTop: value }), value);
  for (const value of [null, undefined, {}, { detailScrollTop: -1 }, { detailScrollTop: '420' }, { detailScrollTop: Infinity }, { detailScrollTop: NaN }, { detailScrollTop: 10_000_001 }]) assert.equal(detailScrollTop(value), 0);
});

test('a new detail or actor entry starts at the top without inheriting the previous scroll', () => {
  const previous = { view: 'video', query: '', detail: 'video-12', contentId: 12 };
  const state = { kwave: true, detailEntry: true, detailDepth: 1, detailOrigin: '#/video', detailScrollTop: 1800 };
  assert.equal(detailScrollTop(detailHistory({ ...previous, actorId: 5 }, previous, state, false)), 0);
  assert.equal(detailScrollTop(detailHistory({ ...previous, detail: 'video-13' }, previous, state, false)), 0);
  assert.equal(state.detailScrollTop, 1800);
});
