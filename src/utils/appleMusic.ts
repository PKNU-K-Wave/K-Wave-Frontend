// 애플뮤직 곡 번호로 전곡 듣기 링크를 만든다 (나라는 애플뮤직이 보는 사람 기준으로 정함). 숫자가 아니면 만들지 않는다
export function appleMusicSongUrl(trackId?: string | null) {
  const value = trackId?.trim();
  if (!value || !/^\d{1,15}$/.test(value)) return undefined;
  return `https://music.apple.com/song/${value}`;
}
