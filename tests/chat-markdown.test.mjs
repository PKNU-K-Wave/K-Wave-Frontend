import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Parser } from 'htmlparser2';
import { loadTypescript } from './load-typescript.mjs';

const { ChatAnswer } = await loadTypescript('../src/components/ChatAnswer.tsx');
const { assistantMarkdown, safeChatUrl } = await loadTypescript('../src/utils/chatMarkdown.ts');
function render(text, citations) {
  const html = renderToStaticMarkup(createElement(ChatAnswer, { text, citations }));
  const tags = []; const parts = [];
  const parser = new Parser({ onopentag(name, attrs) { tags.push({ name, ...attrs }); }, ontext(text) { parts.push(text); } });
  parser.end(html);
  return { html, tags, text: parts.join('') };
}

test('assistant markdown formats the reported drama answer and both bullet markers', () => {
  const answer = 'Here are some romance-comedy dramas similar to *Crash Landing on You*:\n\n* **Twenty Again**: The OSTs are "Cuckoo" and "Second 20s Title" by Jannabi.\n* **Falling for Innocence**: OST information is not recorded in K-Wave.\n\n- **Another drama**';
  const result = render(answer);
  assert.equal(result.tags.filter(t => t.name === 'strong').length, 3);
  assert.equal(result.tags.filter(t => t.name === 'em').length, 1);
  assert.equal(result.tags.filter(t => t.name === 'li').length, 3);
  assert.ok(result.tags.some(t => t.name === 'ul' && t.class.includes('list-disc')));
  assert.ok(!result.text.includes('*'));
});

test('numbered lists retain their starting number and headings stay compact', () => {
  const result = render('# First\n\n## Second\n\n### Third\n\n3. One\n4. Two');
  assert.ok(result.tags.some(t => t.name === 'ol' && t.start === '3' && t.class.includes('list-decimal')));
  assert.equal(result.tags.filter(t => t.name === 'li').length, 2);
  assert.equal(result.tags.filter(t => /^h[1-6]$/.test(t.name)).length, 0);
  assert.equal(result.tags.filter(t => t.name === 'p' && t.class.includes('font-bold')).length, 3);
});

test('citations inside emphasis and list items remain clickable with Unicode offsets', () => {
  const text = '🎬 <b>한국</b>\n\n* **Romance CITATION** and *music*.\n* Second';
  const start = Array.from(text.slice(0, text.indexOf('CITATION'))).length;
  const result = render(text, [{ startIndex: start, endIndex: start + 8, url: 'https://example.com/a(b)?x=1&y=2', title: 'Source "title" <img src=x>' }]);
  const link = result.tags.find(t => t.name === 'a');
  assert.equal(link.href, 'https://example.com/a%28b%29?x=1&y=2');
  assert.equal(link.target, '_blank'); assert.equal(link.rel, 'noopener noreferrer');
  assert.equal(link.title, 'Source "title" <img src=x>');
  assert.equal(link['aria-label'], 'Source: Source "title" <img src=x>');
  assert.ok(result.html.includes('<strong class="font-bold text-ink">Romance <a'));
  assert.ok(result.text.includes('[1]')); assert.ok(!result.text.includes('CITATION'));
  assert.equal(result.tags.filter(t => t.name === 'li').length, 2);
  assert.equal(result.tags.filter(t => t.name === 'em').length, 1);
});

test('unsafe HTML and Markdown images never become executable elements', () => {
  const result = render('**Safe** <script>alert(1)</script><iframe src="https://evil.test">hidden</iframe><img src=x onerror="alert(2)"><style>body{display:none}</style>\n\n![tracking](https://evil.test/pixel)\n\n&lt;script&gt;alert(3)&lt;/script&gt;');
  assert.equal(result.tags.filter(t => ['script', 'iframe', 'img', 'style', 'object'].includes(t.name)).length, 0);
  assert.ok(!result.text.includes('alert(')); assert.ok(result.text.includes('Safe'));
  assert.equal(result.tags.filter(t => 'onerror' in t).length, 0);
});

test('only safe HTTP(S) links are clickable and unsafe citations stay plain text', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'vbscript:bad', 'file:///tmp/file', '/relative', '//evil.test/x', 'https://name:pass@example.com']) assert.equal(safeChatUrl(url), undefined);
  const result = render('[safe](https://example.com) [unsafe](javascript:alert%281%29) [data](data:text/html,x)');
  assert.deepEqual(result.tags.filter(t => t.name === 'a').map(t => t.href), ['https://example.com/']);
  assert.ok(result.text.includes('unsafe')); assert.ok(result.text.includes('data'));
  assert.equal(assistantMarkdown('**Hi**', [{ startIndex: 2, endIndex: 4, url: 'javascript:bad' }]).text, '**Hi**');
});

test('source URLs and titles cannot inject Markdown or additional links', () => {
  const result = render('**REF**', [{ startIndex: 2, endIndex: 5, url: 'https://example.com/a)[injected](https://evil.test)', title: 'Title\n\n[bad](javascript:bad)' }]);
  assert.equal(result.tags.filter(t => t.name === 'a').length, 1);
  assert.equal(new URL(result.tags.find(t => t.name === 'a').href).hostname, 'example.com');
  assert.equal(result.tags.filter(t => t.name === 'strong').length, 1);
  assert.equal(result.text, '[1]');
});
