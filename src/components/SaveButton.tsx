import { useUI } from "../utils/ui";
import { Heart, RotateCw } from 'lucide-react';
import { useSavedContent } from '../hooks/savedContentContext';
import type { KWaveContent } from '../types/content';
import { favoriteId } from '../utils/savedContent';

export function SaveButton({ item }: { item: KWaveContent }) {
  const t = useUI();
  const saved = useSavedContent();
  const id = favoriteId(item);
  if (!id) return null;
  const active = saved.items.some(value => favoriteId(value) === id);
  const loadFailed = saved.error === 'Could not load favorites.';
  const label = loadFailed ? t('Retry loading favorites') : `${t(active ? 'Unsave' : 'Save')} ${item.title}`;
  return <button type="button" disabled={loadFailed ? saved.retrying : saved.busy} aria-label={label} aria-pressed={loadFailed ? undefined : active} title={saved.signedIn ? label : t("Sign in to save")} onClick={event => { event.stopPropagation(); if (loadFailed) saved.retry(); else saved.toggle(item); }} className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/95 shadow ring-1 ring-ink/10 transition hover:text-coral disabled:opacity-50 ${active ? 'text-coral' : 'text-ink/60'}`}>{loadFailed ? <RotateCw className="h-[18px] w-[18px]" /> : <Heart className="h-[18px] w-[18px]" fill={active ? 'currentColor' : 'none'} />}</button>;
}
