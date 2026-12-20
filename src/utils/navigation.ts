import type { KWaveContent, Language } from '../types/content';

export type View = 'home' | 'video' | 'kpop' | 'food' | 'recommendations' | 'search' | 'login' | 'onboarding' | 'timeline';
export type Route = { view: View; query: string; detail: string | null; contentId?: number; year?: number; actorId?: number };
const paths: Record<View, string> = { home: '/', video: '/video', kpop: '/kpop', food: '/food', recommendations: '/for-you', search: '/search', login: '/login', onboarding: '/preferences', timeline: '/time-machine' };
export function readRoute(hash = window.location.hash): Route {
  const url = new URL(hash.replace(/^#/, '') || '/', 'https://kwave.local');
  const view = (Object.keys(paths) as View[]).find(view => paths[view] === url.pathname) ?? 'home';
  const detail = url.searchParams.get('detail');
  const validDetail = detail && /^(video|song|artist|idol|food)-[\w-]+$/.test(detail) ? detail : null;
  const id = Number(url.searchParams.get('contentId'));
  const year = Number(url.searchParams.get('year'));
  const actorId = Number(url.searchParams.get('actorId'));
  return { view, query: (url.searchParams.get('q') || '').slice(0, 300), detail: validDetail, contentId: Number.isSafeInteger(id) && id > 0 ? id : undefined, ...(view === 'timeline' && Number.isInteger(year) && year >= 1900 && year <= 2100 ? { year } : {}), ...(validDetail?.startsWith('video-') && Number.isSafeInteger(actorId) && actorId > 0 ? { actorId } : {}) };
}
export function routeHash(route: Route): string {
  const params = new URLSearchParams();
  if (route.query && route.view === 'search') params.set('q', route.query);
  if (route.view === 'timeline' && route.year && Number.isInteger(route.year) && route.year >= 1900 && route.year <= 2100) params.set('year', String(route.year));
  if (route.detail) { params.set('detail', route.detail); if (route.contentId) params.set('contentId', String(route.contentId)); }
  if (route.detail?.startsWith('video-') && Number.isSafeInteger(route.actorId) && Number(route.actorId) > 0) params.set('actorId', String(route.actorId));
  return `#${paths[route.view]}${params.size ? `?${params}` : ''}`;
}

export function withoutDetail(route: Route): Route {
  return { ...route, detail: null, contentId: undefined, actorId: undefined };
}

type DetailHistory = { kwave: true; detailEntry: boolean; detailDepth: number; detailOrigin?: string; detailPrevious?: boolean };
export function detailHistory(next: Route, previous: Route, state: unknown, replace: boolean): DetailHistory {
  if (!next.detail) return { kwave: true, detailEntry: false, detailDepth: 0 };
  const prior = readDetailHistory(previous, state);
  return {
    kwave: true, detailEntry: true,
    detailDepth: replace ? (previous.detail ? prior.depth : 0) : (previous.detail ? prior.depth + 1 : 1),
    detailOrigin: routeHash(previous.detail ? prior.origin : withoutDetail(previous)),
    detailPrevious: Boolean(previous.detail) && (!replace || hasPreviousDetail(previous, state)),
  };
}

export function readDetailHistory(route: Route, value: unknown): { depth: number; origin: Route } {
  const state = value && typeof value === 'object' ? value as Partial<DetailHistory> : {};
  if (state.kwave === true && state.detailEntry && Number.isSafeInteger(state.detailDepth) && Number(state.detailDepth) >= 0 && typeof state.detailOrigin === 'string' && state.detailOrigin.startsWith('#/')) {
    return { depth: Number(state.detailDepth), origin: withoutDetail(readRoute(state.detailOrigin)) };
  }
  return { depth: 0, origin: withoutDetail(route) };
}
export function hasPreviousDetail(route: Route, value: unknown): boolean {
  if (!route.detail) return false;
  if (route.actorId) return true;
  const { depth } = readDetailHistory(route, value);
  const linked = value && typeof value === 'object' && 'detailPrevious' in value && value.detailPrevious === true;
  return depth > 1 || (depth > 0 && Boolean(linked));
}
export function storedLanguage(): Language {
  try { const value = localStorage.getItem('kwave-language'); return value === 'zh' || value === 'ja' ? value : 'en'; } catch { return 'en'; }
}
export function detailSeed(id: string, contentId?: number): KWaveContent {
  const kind = id.startsWith('song-') ? 'song' : id.startsWith('artist-') ? 'idol' : id.startsWith('food-') ? 'food' : 'movie';
  return { id, contentId: contentId ?? (kind === 'movie' ? Number(id.split('-').pop()) : undefined), kind, title: '', subtitle: '', imageUrl: '', tags: [], description: '', year: 0, director: '', cast: [], ostIds: [], streaming: [], artist: '', album: '', releaseYear: 0, relatedIdolIds: [], members: [], instagramUrl: '', relatedSongIds: [], cookTime: '', difficulty: 'Easy', ingredients: [], steps: [] } as KWaveContent;
}
