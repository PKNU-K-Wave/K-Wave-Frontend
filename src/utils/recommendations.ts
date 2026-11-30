import type { ContentKind, KWaveContent } from '../types/content';

export type RecommendationPreference = {
  categories: ContentKind[];
  tags: string[];
};

export type RecommendedContent = {
  item: KWaveContent;
  score: number;
  reasons: string[];
};

const kindGroup: Record<'video' | 'kpop' | 'food', ContentKind[]> = {
  video: ['movie', 'drama'],
  kpop: ['song', 'idol'],
  food: ['food'],
};

export const preferenceOptions = {
  categories: [
    { label: 'K-Video', value: 'video', kinds: kindGroup.video },
    { label: 'K-POP', value: 'kpop', kinds: kindGroup.kpop },
    { label: 'K-Food', value: 'food', kinds: kindGroup.food },
  ],
};

export const defaultPreference: RecommendationPreference = {
  categories: [],
  tags: [],
};

export function calculateRecommendations(
  content: KWaveContent[],
  preference: RecommendationPreference,
  limit = 4,
): RecommendedContent[] {
  return content
    .filter(item => preference.categories.includes(item.kind))
    .filter(item => preference.tags.length === 0 || item.tags.some(tag => preference.tags.some(preferred => normalize(preferred) === normalize(tag))))
    .map((item) => scoreContent(item, preference))
    .filter((result) => result.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, limit);
}

export function getCategoryKinds(categoryValue: string): ContentKind[] {
  if (categoryValue === 'video' || categoryValue === 'kpop' || categoryValue === 'food') {
    return kindGroup[categoryValue];
  }

  return [];
}

export function selectPreferenceCategory(preference: RecommendationPreference, categoryValue: string): RecommendationPreference {
  const kinds = getCategoryKinds(categoryValue);
  if (!kinds.length) return preference;
  if (preference.categories.length && preference.categories.every(kind => kinds.includes(kind))) return preference;
  return { categories: [...kinds], tags: [] };
}

export function normalizePreferenceCategory(preference: RecommendationPreference): RecommendationPreference {
  const first = preference.categories[0];
  if (!first) return { categories: [], tags: [] };
  const group = preferenceOptions.categories.find(option => option.kinds.includes(first));
  if (!group) return { categories: [], tags: [] };
  const categories = preference.categories.filter(kind => group.kinds.includes(kind));
  if (categories.length !== preference.categories.length) return { categories, tags: [] };
  const tags = first === 'food'
    ? preference.tags.filter(tag => /^[A-Z][A-Z_]*$/.test(tag) && !['OST', 'QUICK', 'HOME_FOOD', 'ONE_PAN'].includes(tag))
    : first === 'song' || first === 'idol'
      ? [...new Set(preference.tags.map(tag => ({ Group: 'Group', Solo: 'Solo', '그룹': 'Group', '组合': 'Group', 'グループ': 'Group', '솔로': 'Solo', '独唱': 'Solo', 'ソロ': 'Solo' } as Record<string, string>)[tag]).filter((tag): tag is string => Boolean(tag)))]
      : preference.tags.filter(tag => tag.toUpperCase() !== 'OST');
  return tags.length === preference.tags.length && tags.every((tag, index) => tag === preference.tags[index]) ? preference : { categories, tags };
}

function scoreContent(item: KWaveContent, preference: RecommendationPreference): RecommendedContent {
  let score = 0;
  const reasons: string[] = [];

  if (preference.categories.includes(item.kind)) {
    score += 7;
    reasons.push(kindLabel(item.kind));
  }

  const matchingTags = item.tags.filter((tag) =>
    preference.tags.some((preferredTag) => normalize(preferredTag) === normalize(tag)),
  );

  if (matchingTags.length > 0) {
    score += matchingTags.length * 4;
    reasons.push(...matchingTags);
  }

  const searchableText = normalize(`${item.title} ${item.subtitle} ${item.description} ${item.tags.join(' ')}`);
  const softMatches = preference.tags.filter((tag) => searchableText.includes(normalize(tag)));

  if (softMatches.length > matchingTags.length) {
    score += softMatches.length - matchingTags.length;
  }

  if (hasConnectedCulture(item)) {
    score += 2;
    reasons.push('Connected culture');
  }

  return {
    item,
    score,
    reasons: [...new Set(reasons)].slice(0, 3),
  };
}

function hasConnectedCulture(item: KWaveContent) {
  if (item.kind === 'movie' || item.kind === 'drama') {
    return item.ostIds.length > 0;
  }

  if (item.kind === 'song') {
    return item.relatedIdolIds.length > 0;
  }

  if (item.kind === 'idol') {
    return item.relatedSongIds.length > 0;
  }

  return item.tags.length > 1;
}

function kindLabel(kind: ContentKind) {
  if (kind === 'movie' || kind === 'drama') {
    return 'K-Video';
  }

  if (kind === 'song' || kind === 'idol') {
    return 'K-POP';
  }

  return 'K-Food';
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}
