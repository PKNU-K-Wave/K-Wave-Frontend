import { useEffect, useMemo, useState } from 'react';
import { fetchFoodPage, fetchKPopContent, fetchVideoContent, resolveVideoRelations } from '../api/backend';
import type { FoodContent, IdolContent, KWaveContent, Language, SongContent, VideoContent } from '../types/content';

type ContentState = {
  allContent: KWaveContent[];
  videos: VideoContent[];
  songs: SongContent[];
  idols: IdolContent[];
  foods: FoodContent[];
  foodError: boolean;
  videoError: boolean;
  kpopError: boolean;
  isLoading: boolean;
  retry: () => void;
};

export function useKWaveContent(language: Language): ContentState {
  const [videos, setVideos] = useState<VideoContent[]>([]);
  const [songs, setSongs] = useState<SongContent[]>([]);
  const [idols, setIdols] = useState<IdolContent[]>([]);
  const [videoError, setVideoError] = useState(false);
  const [kpopError, setKpopError] = useState(false);
  const [foods, setFoods] = useState<FoodContent[]>([]);
  const [foodError, setFoodError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);

    Promise.allSettled([
      fetchVideoContent(language, controller.signal),
      fetchKPopContent(controller.signal),
      fetchFoodPage(language, { category: '', vegetarian: false, exclude: [] }, 0, controller.signal),
    ]).then(([videoResult, kpopResult, foodResult]) => {
      if (controller.signal.aborted) {
        return;
      }

      const videoContent = videoResult.status === 'fulfilled' ? videoResult.value : null;
      const kpopContent = kpopResult.status === 'fulfilled' ? kpopResult.value : null;

      setVideos(videoContent ?? []);
      setSongs(kpopContent?.songs ?? []);
      setIdols(kpopContent?.idols ?? []);
      setVideoError(videoResult.status === 'rejected');
      setKpopError(kpopResult.status === 'rejected');
      setFoods(foodResult.status === 'fulfilled' ? foodResult.value.content : []);
      setFoodError(foodResult.status === 'rejected');
      setIsLoading(false);
    });

    return () => controller.abort();
  }, [language, attempt]);

  const currentAllContent = useMemo(() => {
    const mergedContent: KWaveContent[] = [...videos, ...songs, ...idols, ...foods];
    return mergedContent.map((item) =>
      item.kind === 'movie' || item.kind === 'drama' ? resolveVideoRelations(item, mergedContent) : item,
    );
  }, [videos, songs, idols, foods]);

  const resolvedVideos = useMemo(
    () => currentAllContent.filter((item): item is VideoContent => item.kind === 'movie' || item.kind === 'drama'),
    [currentAllContent],
  );

  return {
    allContent: currentAllContent,
    videos: resolvedVideos,
    songs,
    idols,
    foods,
    foodError,
    videoError,
    kpopError,
    isLoading,
    retry: () => setAttempt(value => value + 1),
  };
}
