import { useEffect, useRef } from 'react';
import { useSavedContent } from '../hooks/savedContentContext';
import { useUI } from '../utils/ui';

export function FavoriteError() {
  const t = useUI();
  const saved = useSavedContent();
  const error = saved.error === 'Could not load favorites.' ? null : saved.error;
  const retry = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!error || saved.retrying) return;
    const previous = document.activeElement as HTMLElement | null;
    retry.current?.focus({ preventScroll: true });
    return () => { if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [error, saved.retrying]);
  if (!error) return null;
  return <div role="alert" onClick={event => event.stopPropagation()} className="fixed inset-x-4 bottom-24 z-[70] mx-auto max-w-lg rounded-lg border border-red-200 bg-white p-4 text-sm text-red-700">
    {t(error)}
    <button ref={retry} className="ml-3 min-h-11 underline" disabled={saved.retrying} onClick={saved.retry}>{t('Retry')}</button>
    <button className="ml-3 min-h-11 underline" onClick={saved.dismiss}>{t('Dismiss')}</button>
  </div>;
}
