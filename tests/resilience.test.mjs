import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTypescript } from './load-typescript.mjs';

const { normalizeChatResponse } = await loadTypescript('../src/utils/chatResponse.ts');
const { citedAnswerSegments } = await loadTypescript('../src/utils/chatCitations.ts');
const { detailImageUrl } = await loadTypescript('../src/utils/imageUrl.ts');

test('opaque conversation tokens are optional and malformed tokens are discarded', () => {
  const token='12345678-1234-4234-8234-123456789abc';
  assert.equal(normalizeChatResponse({answer:'Answer',conversationToken:token}).conversationToken,token);
  for(const value of [null,123,'unsafe token','a'.repeat(100)])assert.equal(normalizeChatResponse({answer:'Answer',conversationToken:value}).conversationToken,null);
});

test('empty chat answers are failures rather than invented catalog answers', () => {
  for (const value of [null, {}, { answer: null }, { answer: '' }, { answer: '  ' }]) {
    assert.throws(() => normalizeChatResponse(value));
  }
});

test('chat retains valid answers and removes malformed optional cards and citations', () => {
  const response = normalizeChatResponse({ answer: 'Try a drama.', suggestions: [null, {},
    { id: 'movie-1', title: 'Movie', contentType: 'movie', domainId: 1, tags: null }], citations: [null, {}] });
  assert.equal(response.answer, 'Try a drama.');
  assert.equal(response.suggestions.length, 1);
  assert.deepEqual(response.suggestions[0].tags, []);
  assert.deepEqual(response.citations, []);
  assert.deepEqual(normalizeChatResponse({ answer: 'No matches', suggestions: null }).suggestions, []);
});

test('citations tolerate nulls and reject unsafe or invalid ranges', () => {
  assert.deepEqual(citedAnswerSegments(null, null), []);
  assert.deepEqual(citedAnswerSegments('hello', [null, { url: 'javascript:alert(1)', startIndex: 0, endIndex: 5 }]), [{ text: 'hello' }]);
  assert.deepEqual(citedAnswerSegments('hello', [{ url: 'https://example.com', startIndex: 0, endIndex: 5, title: 'Source' }]), [{ text: '[1]', url: 'https://example.com', title: 'Source' }]);
});

test('only original TMDB posters are resized, thumbnails and other sources stay intact', () => {
  assert.equal(detailImageUrl('https://image.tmdb.org/t/p/original/a.jpg?x=1'), 'https://image.tmdb.org/t/p/w780/a.jpg?x=1');
  for (const value of ['', '/poster.jpg', 'https://image.tmdb.org/t/p/w342/a.jpg', 'https://other.test/t/p/original/a.jpg']) assert.equal(detailImageUrl(value), value);
});
