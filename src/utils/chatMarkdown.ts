import type { ChatCitation } from '../api/backend';
import { citedAnswerSegments } from './chatCitations';
import { displayText } from './displayText';

export function safeChatUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return undefined;
    return url.href;
  } catch { return undefined; }
}

export function assistantMarkdown(answer: string, citations: ChatCitation[] = []) {
  const sources = new Map<string, string>();
  // Resolve code-point citation offsets before HTML cleanup changes the source length.
  const text = citedAnswerSegments(answer, citations).map(segment => {
    if (!segment.url) return displayText(segment.text, false);
    const href = safeChatUrl(segment.url)!;
    const destination = href.replace(/[()<>\\]/g, character => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
    sources.set(destination, segment.title || href);
    const label = segment.text.replace(/[[\]\\]/g, '\\$&');
    return `[${label}](<${destination}>)`;
  }).join('');
  return { text, sources };
}
