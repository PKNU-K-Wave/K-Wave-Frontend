import { fetchFoodCategories, fetchFoodPage, fetchRecommendationTags, fetchRecommendations, fetchVideoGenres, recommendationToContent } from './backend';
import type { KWaveContent, Language } from '../types/content';
import type { RecommendationPreference } from '../utils/recommendations';
import type { TasteOption } from '../utils/tasteOptions';

export async function fetchTasteOptions(categories: RecommendationPreference['categories'], language: Language, signal: AbortSignal, token?: string): Promise<TasteOption[]> {
  if (!categories.length) return [];
  if (categories.every(kind => kind === 'food')) {
    return (await fetchFoodCategories(language, signal)).filter(row => row.foodCount > 0)
      .map(row => ({ value: row.code, label: row.name, aliases: [row.name] }));
  }
  if (categories.every(kind => kind === 'movie' || kind === 'drama')) {
    // Codes remain stable across languages; old translated saved names are aliases, not extra chips.
    const languages: Array<Language | 'ko'> = ['en', 'zh', 'ja', 'ko'];
    const type = categories.length === 1 ? categories[0].toUpperCase() : '';
    const lists = await Promise.all(languages.map(lang => fetchVideoGenres(lang, type, signal)));
    return lists[languages.indexOf(language)].filter(row => row.count > 0).map(row => ({
      value: row.code, label: row.name,
      aliases: lists.flatMap(list => list.filter(other => other.code === row.code).map(other => other.name)),
    }));
  }
  const tags = await fetchRecommendationTags(categories, language, signal, token);
  if (!Array.isArray(tags) || tags.some(tag => typeof tag !== 'string')) throw new Error('Invalid taste options.');
  return [...new Set(tags)].map(tag => ({ value: tag, label: tag, aliases: [] }));
}

export async function fetchTasteRecommendations(preference: RecommendationPreference, language: Language, signal: AbortSignal, token?: string): Promise<KWaveContent[]> {
  if (!preference.categories.length) return [];
  if (!preference.categories.every(kind => kind === 'food')) {
    return (await fetchRecommendations(preference, language, signal, token)).map(recommendationToContent);
  }
  const categories = await fetchFoodCategories(language, signal);
  const selected = preference.tags.length
    ? categories.filter(row => preference.tags.includes(row.code) && row.foodCount > 0).map(row => row.code)
    : [''];
  if (!selected.length) return [];
  const pages = await Promise.all(selected.map(category => fetchFoodPage(language, { category, vegetarian: false, exclude: [] }, 0, signal)));
  // Interleave the server-ordered category lists so each selected category can appear.
  const picks = new Map<string, KWaveContent>();
  for (let index = 0; index < 4 && picks.size < 4; index++) {
    for (const page of pages) {
      const item = page.content[index];
      if (item) picks.set(item.id, item);
      if (picks.size === 4) break;
    }
  }
  return [...picks.values()];
}
