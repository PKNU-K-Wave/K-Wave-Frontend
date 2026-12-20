import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { fetchArtistGroups, type ArtistGroup } from '../api/backend';
import type { KWaveContent, Language } from '../types/content';
import { detailSeed } from '../utils/navigation';
import { useUI } from '../utils/ui';
import { ContentImage } from './ContentImage';

export function ArtistGroups({ artistId, language, onOpen }: { artistId: number; language: Language; onOpen: (item: KWaveContent) => void }) {
  const t = useUI();
  const [groups, setGroups] = useState<ArtistGroup[]>([]);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setGroups([]); setFailed(false);
    void fetchArtistGroups(artistId, language, controller.signal).then(rows => {
      if (!controller.signal.aborted) setGroups(rows);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [artistId, language, retry]);
  if (!groups.length && !failed) return null;
  return <section aria-label={t('Original groups')}>
    <h3 className="text-lg font-black">{t('Original groups')}</h3>
    {failed ? <p role="status" className="mt-3 text-sm text-ink/60">{t('Could not load group connections.')} <button type="button" className="min-h-11 font-bold text-sea" onClick={() => setRetry(value => value + 1)}>{t('Try again')}</button></p>
      : <div className="mt-4 grid gap-3 sm:grid-cols-2">{groups.map(group => <button key={group.artistId} type="button" onClick={() => onOpen({ ...detailSeed(`artist-${group.artistId}`), title: group.name, imageUrl: group.repImgUrl || '' })} className="flex min-w-0 items-center gap-3 rounded-lg bg-white p-3 text-left transition hover:bg-sea/10">
        <ContentImage src={group.repImgUrl} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
        <span className="min-w-0 flex-1"><span className="block break-words text-sm font-black">{group.name}</span>{group.memberName && <span className="mt-1 block break-words text-xs text-ink/55">{group.memberName}</span>}{group.isFormer === true && <span className="mt-1 block text-xs font-semibold text-sea">{t('Former member')}</span>}</span>
        <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 text-sea" />
      </button>)}</div>}
  </section>;
}
