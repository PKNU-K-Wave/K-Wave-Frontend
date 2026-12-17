import { Play } from 'lucide-react';
import type { Ref } from 'react';
import type { Language, VideoTrailer } from '../types/content';
import { trailerText } from '../utils/trailerText';
import { youtubeEmbedUrl } from '../utils/youtube';

// 작품 상세 제목 아래 '예고편 보기' 버튼
export function WatchTrailerButton({ trailer, language, onClick, buttonRef }: { trailer: VideoTrailer; language: Language; onClick: () => void; buttonRef?: Ref<HTMLButtonElement> }) {
  return (
    <button
      ref={buttonRef}
      type="button"
      className="mt-4 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-ink px-5 text-sm font-black text-white shadow-soft transition hover:bg-ink/85 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-coral"
      onClick={onClick}
    >
      <Play className="h-4 w-4 fill-current text-coral" aria-hidden="true" />
      {trailerText(language, trailer.kind).watch}
    </button>
  );
}

// 상세 맨 위(포스터·제목 자리 전체)를 대신하는 예고편 재생 칸 — 위쪽 띠에 제목, 오른쪽 닫기 버튼은 상세 창이 띠 위에 얹음
export function TrailerStage({ trailer, title, language }: { trailer: VideoTrailer; title: string; language: Language }) {
  const text = trailerText(language, trailer.kind);
  return (
    <div className="bg-ink sm:rounded-t-lg">
      <p className="flex h-16 items-center truncate pl-5 pr-20 text-sm font-black text-white sm:pl-8">
        <span className="mr-2 text-coral">{text.kind}</span>
        <span className="truncate">{title}</span>
      </p>
      <div className="mx-auto aspect-video w-full max-w-[calc((100vh-8rem)*16/9)]">
        <iframe
          className="h-full w-full"
          src={youtubeEmbedUrl(trailer.youtubeKey)}
          title={trailer.name ?? `${title} ${text.kind}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    </div>
  );
}
