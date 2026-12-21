import { ExternalLink, MapPin } from 'lucide-react';
import type { VideoContent } from '../types/content';
import { useUI } from '../utils/ui';
import { ContentImage } from './ContentImage';

// 작품 상세의 촬영지 (백엔드 VideoResponse.filmingLocations, #173).
// "작품 속 음식"(FoodSceneConnections) 카드와 같은 모양. 카드를 누르면 구글맵을 새 탭으로 연다
export function FilmingLocations({ item }: { item: VideoContent }) {
  const t = useUI();
  const places = item.filmingLocations ?? [];
  if (!places.length) return null;
  const title = t('Filming locations');
  return <section aria-label={title}>
    <h3 className="flex items-center gap-2 text-lg font-black"><MapPin className="h-4 w-4 text-sea" />{title}</h3>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{places.map(place => {
      const subtitle = [place.name !== place.nameKo ? place.nameKo : '', place.region ?? ''].filter(Boolean).join(' · ');
      return <a key={place.nameKo} href={place.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`${place.name} — ${t('View on map')}`} className="flex min-w-0 items-start gap-3 rounded-lg bg-white p-3 text-left transition hover:bg-sea/10">
        {place.imageUrl
          ? <ContentImage src={place.imageUrl} alt="" className="h-16 w-20 shrink-0 rounded object-cover" />
          : <span aria-hidden="true" className="grid h-16 w-20 shrink-0 place-items-center rounded bg-ink/5 text-ink/30"><MapPin className="h-6 w-6" /></span>}
        <span className="min-w-0 flex-1">
          <span className="block break-words text-sm font-bold">{place.name}</span>
          {subtitle && <span className="mt-1 block text-xs text-sea">{subtitle}</span>}
          {place.scene && <span lang={place.sceneLanguage ?? undefined} className="mt-2 block break-words text-xs leading-6 text-ink/65">{place.scene}</span>}
          {place.scene && place.sceneLanguage === 'ko' && <span className="mt-1 block text-[11px] text-ink/55">{t('Korean original')}</span>}
        </span>
        <ExternalLink aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-ink/45" />
      </a>;
    })}</div>
  </section>;
}
