import type { ChatApiResponse, ChatCitation, RecommendationApiResponse } from '../api/backend';

export function normalizeChatResponse(value: unknown): ChatApiResponse {
  if (!value || typeof value !== 'object') throw new Error('Invalid chat response');
  const row = value as Record<string, unknown>;
  if (typeof row.answer !== 'string' || !row.answer.trim()) throw new Error('Empty chat answer');
  const suggestions: RecommendationApiResponse[] = [];
  for (const value of Array.isArray(row.suggestions) ? row.suggestions : []) {
    if (!value || typeof value !== 'object') continue;
    const item = value as RecommendationApiResponse;
    if (typeof item.id !== 'string' || !item.id || typeof item.title !== 'string' || !item.title.trim()
      || !['movie', 'drama', 'song', 'idol', 'food', 'recipe'].includes(item.contentType)
      || !Number.isSafeInteger(item.domainId) || item.domainId <= 0) continue;
    suggestions.push({ ...item, subtitle: typeof item.subtitle === 'string' ? item.subtitle : '',
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : '',
      tags: Array.isArray(item.tags) ? item.tags.filter(tag => typeof tag === 'string') : [],
      description: typeof item.description === 'string' ? item.description : '',
      reasons: Array.isArray(item.reasons) ? item.reasons.filter(reason => typeof reason === 'string') : [] });
  }
  return { answer: row.answer, suggestions,
    conversationToken: typeof row.conversationToken === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(row.conversationToken) ? row.conversationToken : null,
    responseMode: row.responseMode === 'llm' || row.responseMode === 'web' ? row.responseMode : 'catalog',
    citations: Array.isArray(row.citations) ? row.citations.filter((citation): citation is ChatCitation =>
      Boolean(citation) && typeof citation === 'object' && typeof citation.url === 'string'
      && Number.isInteger(citation.startIndex) && Number.isInteger(citation.endIndex)) : [] };
}
