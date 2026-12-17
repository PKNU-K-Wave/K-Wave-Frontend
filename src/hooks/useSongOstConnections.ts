import { useEffect, useState } from 'react';
import { fetchSongOstConnections, type SongOstConnections } from '../api/backend';
import type { Language } from '../types/content';

export type SongOstState = { data: SongOstConnections | null; loading: boolean; failed: boolean; retry: () => void };

// 곡 번호로 OST 연결(나온 작품 + 같은 가수 OST)을 불러온다
export function useSongOstConnections(songId: number, language: Language): SongOstState {
  const [data, setData] = useState<SongOstConnections | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setData(null); setFailed(false); setLoading(Number.isSafeInteger(songId) && songId > 0);
    if (!(Number.isSafeInteger(songId) && songId > 0)) return;
    fetchSongOstConnections(songId, language, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [songId, language, attempt]);
  return { data, loading, failed, retry: () => setAttempt(value => value + 1) };
}

