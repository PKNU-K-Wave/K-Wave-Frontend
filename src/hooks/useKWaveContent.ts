import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchFoodPage, fetchKPopContent, fetchVideoContent, resolveVideoRelations } from '../api/backend';
import type { KWaveContent, Language, VideoContent } from '../types/content';

const loadMusic = (language: Language, signal: AbortSignal) => fetchKPopContent(signal, language);
const loadFoods = async (language: Language, signal: AbortSignal) => (await fetchFoodPage(language, { category: '', vegetarian: false, exclude: [] }, 0, signal)).content;

function useHomeFeed<T>(language: Language, load: (language: Language, signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ language, data: null as T | null, loading: true, error: false });
  useEffect(() => {
    const controller = new AbortController();
    setState({ language, data: null, loading: true, error: false });
    void load(language, controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ language, data, loading: false, error: false });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ language, data: null, loading: false, error: true });
    });
    return () => controller.abort();
  }, [language, load, attempt]);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { ...(state.language === language ? state : { data: null, loading: true, error: false }), retry };
}

export function useKWaveContent(language: Language) {
  const video = useHomeFeed(language, fetchVideoContent);
  const music = useHomeFeed(language, loadMusic);
  const food = useHomeFeed(language, loadFoods);
  const currentAllContent = useMemo(() => {
    const mergedContent: KWaveContent[] = [...(video.data ?? []), ...(music.data?.songs ?? []), ...(music.data?.idols ?? []), ...(food.data ?? [])];
    return mergedContent.map((item) =>
      item.kind === 'movie' || item.kind === 'drama' ? resolveVideoRelations(item, mergedContent) : item,
    );
  }, [video.data, music.data, food.data]);

  const resolvedVideos = useMemo(
    () => currentAllContent.filter((item): item is VideoContent => item.kind === 'movie' || item.kind === 'drama'),
    [currentAllContent],
  );

  return {
    allContent: currentAllContent,
    videos: resolvedVideos,
    songs: music.data?.songs ?? [], idols: music.data?.idols ?? [], foods: food.data ?? [],
    videoError: video.error, kpopError: music.error, foodError: food.error,
    videoLoading: video.loading, kpopLoading: music.loading, foodLoading: food.loading,
    isLoading: video.loading || music.loading || food.loading,
    retry: (group?: 'video' | 'kpop' | 'food') => {
      if (!group || group === 'video') video.retry();
      if (!group || group === 'kpop') music.retry();
      if (!group || group === 'food') food.retry();
    },
  };
}
