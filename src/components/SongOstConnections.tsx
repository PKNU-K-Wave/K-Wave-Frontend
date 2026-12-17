import { ChevronRight, Clapperboard, Music2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import type { ArtistOstLink } from '../api/backend';
import type { SongOstState as State } from '../hooks/useSongOstConnections';
import type { KWaveContent, Language, VideoContent } from '../types/content';
import { ContentImage } from './ContentImage';

const labels = {
  en: { ostOf: 'OST of', moreBy: 'More OSTs by {artist}', drama: 'Drama', movie: 'Movie', more: 'Load more', less: 'Show less', failed: 'Could not load connected titles.', retry: 'Try again' },
  zh: { ostOf: '原声带出自', moreBy: '{artist} 的更多原声带', drama: '电视剧', movie: '电影', more: '加载更多', less: '收起', failed: '无法加载相关作品。', retry: '重试' },
  ja: { ostOf: 'このOSTの作品', moreBy: '{artist}のほかのOST', drama: 'ドラマ', movie: '映画', more: 'もっと見る', less: '折りたたむ', failed: '関連作品を読み込めませんでした。', retry: '再試行' },
};
const PAGE = 6;
// 이 곡이 나온 작품 칸 (불러오는 중·실패 표시도 여기서 한 번만 한다)
export function SongOstOf({ state, language, onOpen }: { state: State; language: Language; onOpen: (item: KWaveContent) => void }) {
  const text = labels[language];
  if (state.loading) return <div aria-busy="true" className="h-24 rounded-lg bg-ink/5 motion-safe:animate-pulse" />;
  if (state.failed) return <p role="status" className="flex flex-wrap items-center gap-3 text-sm text-ink/65">{text.failed}<button onClick={state.retry} className="inline-flex min-h-11 items-center gap-2 font-bold text-sea-deep"><RefreshCw className="h-4 w-4" />{text.retry}</button></p>;
  const videos = state.data?.ostOf ?? [];
  if (!videos.length) return null;
  return <section aria-label={text.ostOf}>
    <h3 className="flex items-center gap-2 text-lg font-black"><Clapperboard className="h-4 w-4 text-sea" />{text.ostOf}</h3>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{videos.map(video => <OstCard key={video.id} video={video} title={video.title} meta={videoMeta(video, language)} onOpen={onOpen} />)}</div>
  </section>;
}

// 같은 가수의 다른 OST 칸 (6개씩 펼친다)
export function ArtistOsts({ state, artist, language, onOpen }: { state: State; artist: string; language: Language; onOpen: (item: KWaveContent) => void }) {
  const text = labels[language];
  const [visible, setVisible] = useState(PAGE);
  const links = state.data?.artistOsts ?? [];
  if (!links.length) return null;
  const heading = text.moreBy.replace('{artist}', artist || '');
  return <section aria-label={heading}>
    <h3 className="flex items-center gap-2 text-lg font-black"><Music2 className="h-4 w-4 text-sea" />{heading}</h3>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{links.slice(0, visible).map(link => <OstCard key={`${link.songId}:${link.video.id}`} video={link.video} image={link.albumImgUrl} title={link.songTitle} meta={artistOstMeta(link, language)} onOpen={onOpen} />)}</div>
    {links.length > PAGE && <div className="mt-3 flex flex-wrap gap-4">
      {visible < links.length && <button onClick={() => setVisible(value => value + PAGE)} className="min-h-11 text-sm font-bold text-sea-deep">{text.more} ({Math.min(PAGE, links.length - visible)})</button>}
      {visible > PAGE && <button onClick={() => setVisible(PAGE)} className="min-h-11 text-sm font-bold text-ink/65">{text.less}</button>}
    </div>}
  </section>;
}

// 카드 한 장: 누르면 그 작품 상세로 간다
function OstCard({ video, image, title, meta, onOpen }: { video: VideoContent; image?: string; title: string; meta: string; onOpen: (item: KWaveContent) => void }) {
  return <button onClick={() => onOpen(video)} className="flex min-w-0 items-center gap-3 rounded-lg bg-white p-3 text-left transition hover:bg-sea/10">
    <ContentImage src={image || video.imageUrl} alt="" className={`shrink-0 rounded object-cover ${image ? 'h-16 w-16' : 'h-20 w-14'}`} />
    <span className="min-w-0 flex-1"><span className="block truncate text-sm font-black">{title}</span><span className="mt-1 line-clamp-2 break-words text-xs font-semibold text-sea-deep">{meta}</span></span>
    <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-ink/60" />
  </button>;
}

// 작품 카드 아래 줄: 종류 · 연도
function videoMeta(video: VideoContent, language: Language) {
  return [labels[language][video.kind], video.year ? String(video.year) : ''].filter(Boolean).join(' · ');
}

// 가수 OST 카드 아래 줄: 작품 제목 · 연도
function artistOstMeta(link: ArtistOstLink, language: Language) {
  return [link.video.title, link.video.year ? String(link.video.year) : labels[language][link.video.kind]].filter(Boolean).join(' · ');
}
