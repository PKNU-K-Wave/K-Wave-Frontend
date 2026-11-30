export function detailImageUrl(value: string): string {
  try {
    const url = new URL(value);
    if (url.hostname === 'image.tmdb.org' && /^\/t\/p\/original\//.test(url.pathname)) {
      url.pathname = url.pathname.replace('/t/p/original/', '/t/p/w780/');
      return url.href;
    }
  } catch { /* Keep local assets and empty placeholders unchanged. */ }
  return value;
}
