import type { Language, VideoTrailer } from '../types/content';

const texts = {
  en: { Trailer: 'Trailer', Teaser: 'Teaser', watchTrailer: 'Watch trailer', watchTeaser: 'Watch teaser', close: 'Close trailer' },
  zh: { Trailer: '预告片', Teaser: '先导预告', watchTrailer: '观看预告片', watchTeaser: '观看先导预告', close: '关闭预告片' },
  ja: { Trailer: '予告編', Teaser: 'ティザー', watchTrailer: '予告編を見る', watchTeaser: 'ティザーを見る', close: '予告編を閉じる' },
} as const;

// 화면 언어에 맞는 예고편 문구 (한국어·기타는 영어)
export function trailerText(language: Language, kind: VideoTrailer['kind']) {
  const text = texts[language === 'zh' || language === 'ja' ? language : 'en'];
  return { kind: text[kind], watch: kind === 'Teaser' ? text.watchTeaser : text.watchTrailer, close: text.close };
}
