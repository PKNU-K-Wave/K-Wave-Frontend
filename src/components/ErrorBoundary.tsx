import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  render() {
    if (!this.state.failed) return this.props.children;
    let language = 'en';
    try { language = localStorage.getItem('kwave-language') || 'en'; } catch { /* Storage is optional. */ }
    const copy = language === 'zh'
      ? ['页面暂时无法显示', '请重新加载。您的登录和收藏不会被清除。', '重新加载']
      : language === 'ja'
        ? ['ページを表示できません', '再読み込みしてください。ログインやお気に入りは削除されません。', '再読み込み']
        : ['Something went wrong', 'Please reload this page. Your sign-in and saved collection will not be cleared.', 'Reload page'];
    return <main role="alert" className="mx-auto max-w-xl px-6 py-20 text-ink"><h1 className="text-2xl font-black">{copy[0]}</h1><p className="mt-4 text-sm leading-7">{copy[1]}</p><button className="mt-6 min-h-11 rounded-lg bg-ink px-5 font-bold text-white" onClick={() => window.location.reload()}>{copy[2]}</button></main>;
  }
}
