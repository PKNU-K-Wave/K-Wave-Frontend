// 유튜브 영상 번호 (watch?v= 뒤 11자)
const YOUTUBE_KEY = /^[A-Za-z0-9_-]{11}$/;

// 유튜브 영상 번호 형식인지
export function isYoutubeKey(value: unknown): value is string {
  return typeof value === 'string' && YOUTUBE_KEY.test(value);
}

// 예고편 썸네일 (모든 영상에 있는 480×360 크기)
export function youtubeThumbnailUrl(key: string): string {
  return `https://i.ytimg.com/vi/${key}/hqdefault.jpg`;
}

// 누른 뒤 그 자리에서 재생할 주소 (재생 전에는 쿠키를 남기지 않는 nocookie 주소, 끝나도 다른 채널 영상을 권하지 않음)
export function youtubeEmbedUrl(key: string): string {
  return `https://www.youtube-nocookie.com/embed/${key}?autoplay=1&rel=0&playsinline=1`;
}
