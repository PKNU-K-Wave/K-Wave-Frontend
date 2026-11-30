import type { FoodContent, KWaveContent, VideoContent } from '../types/content';

export type SceneLink = { target: KWaveContent; scene: string; language?: string };
const validId = (id: number) => Number.isSafeInteger(id) && id > 0;

export function foodSceneLinks(item: FoodContent | VideoContent): SceneLink[] {
  const links: SceneLink[] = [];
  if (item.kind === 'food') {
    for (const row of item.foodInfo?.videos ?? []) {
      if (!row || !validId(row.contentId) || !row.title?.trim() || !['MOVIE','DRAMA'].includes(row.type?.toUpperCase())) continue;
      links.push({ target: {
        id: `video-${row.contentId}`, contentId: row.contentId, kind: row.type.toUpperCase() === 'DRAMA' ? 'drama' : 'movie',
        title: row.title, subtitle: row.year ? String(row.year) : '', imageUrl: row.posterThumbUrl || '', tags: [], description: '',
        year: row.year ?? 0, director: '', cast: [], ostIds: [], streaming: [],
      }, scene: row.scene || '', language: row.sceneLanguage || undefined });
    }
  } else {
    for (const row of item.foods ?? []) {
      if (!row || !validId(row.foodId) || !validId(row.contentId) || !row.name?.trim()) continue;
      links.push({ target: {
        id: `food-${row.foodId}`, contentId: row.contentId, kind: 'food', title: row.name,
        subtitle: '', imageUrl: row.imageUrl || '', tags: [], description: '', ingredients: [], steps: [],
      }, scene: row.scene || '', language: row.sceneLanguage || undefined });
    }
  }
  return [...new Map(links.map(link => [link.target.id, link])).values()];
}
