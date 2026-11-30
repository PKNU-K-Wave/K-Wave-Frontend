import { useEffect, useState } from 'react';
import { fetchTasteOptions } from '../api/tastePreferences';
import { withAccessToken } from '../api/auth';
import type { RecommendationPreference } from '../utils/recommendations';
import type { TasteOption } from '../utils/tasteOptions';
import type { Language } from '../types/content';

export function usePreferenceTags(preference: RecommendationPreference, language: Language) {
  const categoriesKey = preference.categories.join(',');
  const key = `${language}:${categoriesKey}`;
  const remote = preference.categories.length > 0;
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ key: '', tags: null as TasteOption[] | null, failed: false });
  useEffect(() => {
    if (!remote) return;
    const controller = new AbortController();
    setState({ key, tags: null, failed: false });
    void withAccessToken(token => fetchTasteOptions(categoriesKey.split(',') as RecommendationPreference['categories'], language, controller.signal, token)).then(tags => {
      if (!controller.signal.aborted) setState({ key, tags, failed: false });
    }).catch(() => {
      if (!controller.signal.aborted) setState({ key, tags: null, failed: true });
    });
    return () => controller.abort();
  }, [key, categoriesKey, language, remote, attempt]);
  const current = state.key === key ? state : { tags: null, failed: false };
  const loading = remote && current.tags === null && !current.failed;
  return {
    tags: remote ? current.tags ?? [] : [],
    loading, failed: remote && current.failed, retry: () => setAttempt(value => value + 1),
  };
}
