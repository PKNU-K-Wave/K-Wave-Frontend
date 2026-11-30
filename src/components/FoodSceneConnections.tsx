import { ChevronRight, Clapperboard, Soup } from 'lucide-react';
import type { FoodContent, KWaveContent, Language, VideoContent } from '../types/content';
import { foodSceneLinks } from '../utils/foodScenes';
import { useUI } from '../utils/ui';
import { ContentImage } from './ContentImage';

export function FoodSceneConnections({ item, language, onOpen }: { item: FoodContent | VideoContent; language: Language; onOpen: (item: KWaveContent) => void }) {
  const t = useUI();
  const links = foodSceneLinks(item);
  if (!links.length) return null;
  const title = t(item.kind === 'food' ? 'Seen in' : 'Food in this title');
  const Icon = item.kind === 'food' ? Clapperboard : Soup;
  return <section aria-label={title}>
    <h3 className="flex items-center gap-2 text-lg font-black"><Icon className="h-4 w-4 text-sea" />{title}</h3>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{links.map(({ target, scene, language: sceneLanguage }) => <button key={target.id} onClick={() => onOpen(target)} className="flex min-w-0 items-start gap-3 rounded-lg bg-white p-3 text-left transition hover:bg-sea/10">
      <ContentImage src={target.imageUrl} alt="" className={`shrink-0 rounded object-contain ${target.kind === 'food' ? 'h-16 w-16' : 'h-20 w-14'}`} />
      <span className="min-w-0 flex-1"><span className="block break-words text-sm font-bold">{target.title}</span>{target.subtitle && <span className="mt-1 block text-xs text-sea">{target.subtitle}</span>}{scene && <span lang={sceneLanguage} className="mt-2 block whitespace-pre-line break-words text-xs leading-6 text-ink/65">{scene}</span>}{scene && sceneLanguage !== language && sceneLanguage === 'ko' && <span className="mt-1 block text-[11px] text-ink/55">{t('Korean original')}</span>}</span>
      <ChevronRight aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-ink/45" />
    </button>)}</div>
  </section>;
}
