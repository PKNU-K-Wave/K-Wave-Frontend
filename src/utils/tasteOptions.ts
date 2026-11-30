import type { RecommendationPreference } from './recommendations';

export type TasteOption = { value: string; label: string; aliases: string[] };
const key = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

export function isTasteSelected(tags: string[], option: TasteOption): boolean {
  const aliases = new Set([option.value, ...option.aliases].map(key));
  return tags.some(tag => aliases.has(key(tag)));
}

export function toggleTasteOption(preference: RecommendationPreference, option: TasteOption): RecommendationPreference {
  const aliases = new Set([option.value, ...option.aliases].map(key));
  const remaining = preference.tags.filter(tag => !aliases.has(key(tag)));
  return { ...preference, tags: isTasteSelected(preference.tags, option) ? remaining : [...remaining, option.value] };
}
