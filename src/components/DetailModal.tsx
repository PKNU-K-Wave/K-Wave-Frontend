import { useUI } from "../utils/ui";
import { ContentImage } from "./ContentImage";
import { FoodDetails as LiveFoodDetails } from './FoodDetails';
import { ArrowUpRight, ExternalLink, Instagram, Link2, MessageCircle, Music2, Play, Quote, Users, X, Share2, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ActorPanel } from './ActorPanel';
import { ScrollToTop } from './ScrollToTop';
import { detailScrollTop, useDetailScroll } from '../hooks/useDetailScroll';
import { SongPreview } from './SongPreview';
import { appleMusicSongUrl } from '../utils/appleMusic';
import { ArtistOsts, SongOstOf } from './SongOstConnections';
import { useSongOstConnections } from '../hooks/useSongOstConnections';
import { SaveButton } from './SaveButton';
import { FavoriteError } from './FavoriteError';
import { VideoConnections } from './VideoConnections';
import { TrailerStage, WatchTrailerButton } from './VideoTrailerPlayer';
import { trailerText } from '../utils/trailerText';
import { FoodSceneConnections } from './FoodSceneConnections';
import { FilmingLocations } from './FilmingLocations';
import { detailImageUrl } from '../utils/imageUrl';
import { SimilarArtists } from './SimilarArtists';
import { ArtistGroups } from './ArtistGroups';
import { detailSeed } from '../utils/navigation';
import { seasonLabel, translationNotice } from '../utils/videoPresentation';
import type { Language, Person } from '../types/content';
import type { FoodContent, IdolContent, KWaveContent, SongContent, VideoContent } from '../types/content';

type DetailModalProps = {
  item: KWaveContent | null;
  allContent: KWaveContent[];
  onClose: () => void;
  onBack: () => void;
  canBack?: boolean;
  suspended?: boolean;
  actorId: number | null;
  onActor: (id: number) => void;
  onOpenRelated: (item: KWaveContent) => void;
  onAsk: (item: KWaveContent) => void;
  language: Language;
  loading?: boolean;
  error?: boolean;
  onRetry?: () => void;
};

export function DetailModal({ item, allContent, onClose: closeDetails, onBack, canBack = false, suspended = false, actorId, onActor: navigateActor, onOpenRelated: navigateRelated, onAsk, language, loading, error, onRetry }: DetailModalProps) {
  const t = useUI();
  const [shareStatus, setShareStatus] = useState('');
  const dialog = useRef<HTMLDivElement>(null);
  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;
  const saveScroll = useDetailScroll(dialog, item?.id, actorId);
  const onClose = useCallback(() => { saveScroll(); closeDetails(); }, [saveScroll, closeDetails]);
  const onActor = (id: number) => { saveScroll(); navigateActor(id); };
  const onOpenRelated = useCallback((next: KWaveContent) => { saveScroll(); navigateRelated(next); }, [saveScroll, navigateRelated]);
  const trailer = item && (item.kind === 'movie' || item.kind === 'drama') ? item.trailer : undefined;
  const [trailerFor, setTrailerFor] = useState<string | null>(null);
  const trailerOpen = Boolean(trailer) && trailerFor === item?.id;
  const closeButton = useRef<HTMLButtonElement>(null);
  const watchButton = useRef<HTMLButtonElement>(null);
  const openTrailer = () => { setTrailerFor(item?.id ?? null); dialog.current?.scrollTo({ top: 0 }); requestAnimationFrame(() => closeButton.current?.focus()); };
  const closeTrailer = () => { setTrailerFor(null); requestAnimationFrame(() => watchButton.current?.focus()); };
  const closeRef = useRef(onClose);
  closeRef.current = trailerOpen ? closeTrailer : onClose;
  const hasItem = Boolean(item);
  useEffect(() => {
    if (!hasItem) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusable = () => Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,select,textarea,[tabindex="0"]') ?? []).filter(element => element.getClientRects().length > 0);
    const timer = window.setTimeout(() => {
      if (suspendedRef.current) return;
      const active = document.activeElement;
      if (active instanceof HTMLElement && dialog.current?.contains(active) && active.closest('[role="alert"]')) return;
      const target = detailScrollTop(window.history.state) > 0 ? dialog.current : focusable()[0] ?? dialog.current;
      target?.focus({ preventScroll: true });
    }, 0);
    const keydown = (event: KeyboardEvent) => {
      if (suspendedRef.current) return;
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab') return;
      const nodes = focusable(); const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (!first) { event.preventDefault(); dialog.current?.focus(); return; }
      if (event.shiftKey && (document.activeElement === first || !dialog.current?.contains(document.activeElement))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (document.activeElement === last || !dialog.current?.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', keydown);
    return () => { window.clearTimeout(timer); document.removeEventListener('keydown', keydown); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [hasItem, item?.id, actorId]);
  const openActorTitle = useCallback((next: KWaveContent) => {
    onOpenRelated(next);
  }, [onOpenRelated]);
  if (!item) {
    return null;
  }

  return createPortal(
    <>
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 bg-ink/60 backdrop-blur-sm" />
    <div
      ref={dialog}
      tabIndex={-1}
      className="fixed inset-0 z-50 overflow-y-auto overscroll-contain px-0 py-0 sm:px-4 sm:py-10"
      onClick={onClose}
      role="dialog"
      aria-modal={suspended ? undefined : true}
      aria-label={item.title || 'Content details'}
    >
      <div
        className="relative mx-auto min-h-screen max-w-5xl bg-paper shadow-soft sm:min-h-0 sm:rounded-lg"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 flex gap-2 sm:right-4">
          {canBack && !trailerOpen && <button className="hidden h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/10 bg-white text-ink transition hover:bg-ink/5 md:grid" onClick={() => { saveScroll(); onBack(); }} aria-label={t('Back to previous detail')} title={t('Back to previous detail')}><Undo2 className="h-5 w-5" aria-hidden="true" /></button>}
          <button ref={closeButton} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/10 bg-white text-ink transition hover:bg-coral hover:text-white" onClick={trailerOpen ? closeTrailer : onClose} aria-label={trailerOpen && trailer ? trailerText(language, trailer.kind).close : t('Close all details')} title={trailerOpen && trailer ? trailerText(language, trailer.kind).close : t('Close all details')}><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        <FavoriteError />
        {actorId !== null ? <div className="pt-16"><ActorPanel actorId={actorId} language={language} onOpen={openActorTitle} /></div> : <>
        {trailerOpen && trailer ? <TrailerStage trailer={trailer} title={item.title} language={language} /> :
        <div className="relative grid min-h-[20rem] md:grid-cols-[0.9fr_1.1fr]">
          <div className={`flex justify-center bg-ink/5 p-4 ${item.kind === 'food' ? 'self-start items-start' : 'items-center'}`}>
            {item.kind === 'food' ? <div data-food-detail-image className="aspect-[4/3] w-full overflow-hidden">
              <ContentImage className="h-full w-full object-contain" src={detailImageUrl(item.imageUrl)} alt="" loading="eager" />
            </div> : <ContentImage className="max-h-[65vh] w-full object-contain md:max-h-[36rem]" src={detailImageUrl(item.imageUrl)} alt="" />}
          </div>
          <div className="flex flex-col justify-end p-5 sm:p-8 md:pt-20">
            <div className="mb-3"><SaveButton item={item} /></div>
            <button className="mb-3 inline-flex min-h-11 w-fit items-center gap-2 text-sm font-bold text-sea" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setShareStatus('Link copied'); } catch { setShareStatus(window.location.href); } }}><Share2 className="h-4 w-4" />{t("Copy link")}</button>
            {shareStatus && <p role="status" className="mb-3 break-all text-xs text-sea">{t(shareStatus)}</p>}
            <div className="mb-4 flex flex-wrap gap-2">
              {item.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-white px-3 py-1 text-xs font-black text-ink/60">
                  {tag}
                </span>
              ))}
            </div>
            <p className="text-xs font-black uppercase tracking-[0.18em] text-coral">{item.kind}</p>
            <h2 className="mt-2 text-3xl font-black leading-tight tracking-normal text-ink sm:text-5xl">{item.title}</h2>
            {item.subtitle && <p className="mt-2 text-base font-bold text-sea">{item.subtitle}</p>}
            {trailer && <WatchTrailerButton trailer={trailer} language={language} onClick={openTrailer} buttonRef={watchButton} />}
            <p className="mt-5 max-w-2xl whitespace-pre-line text-sm leading-7 text-ink/65">{item.description}</p>
            {(item.kind === 'movie' || item.kind === 'drama') && translationNotice(language, item.resolvedLanguage) && <p className="mt-3 text-xs font-semibold text-ink/50">{translationNotice(language, item.resolvedLanguage)}</p>}
            {item.kind === 'food' && item.foodInfo?.resolvedLanguage === 'ko' && <p className="mt-3 text-xs text-ink/50">{t('Translation pending')}</p>}
          </div>
        </div>}

        {loading && <p role="status" className="px-5 py-3">{t("Loading details...")}</p>}
        {error && <p role="alert" className="px-5 py-3">{t("Could not load details.")}<button onClick={onRetry} className="min-h-11 underline">{t("Try again")}</button></p>}
        <div className="grid gap-6 p-5 sm:gap-8 sm:p-8 md:grid-cols-[1fr_18rem]">
          <main className="min-w-0">
            {item.kind === 'movie' || item.kind === 'drama' ? (
              <VideoDetails item={item} language={language} allContent={allContent} onOpenRelated={onOpenRelated} onActor={onActor} />
            ) : null}
            {item.kind === 'song' ? <SongDetails item={item} allContent={allContent} onOpenRelated={onOpenRelated} language={language} /> : null}
            {item.kind === 'idol' ? <IdolDetails item={item} language={language} allContent={allContent} onOpenRelated={onOpenRelated} /> : null}
            {item.kind === 'food' && !loading && !error ? item.foodInfo || item.recipeId || item.id.startsWith('food-recipe-') ? <LiveFoodDetails key={item.id} item={item} onOpen={onOpenRelated} /> : <FoodDetails item={item} /> : null}
          </main>

          <aside className="rounded-lg border border-ink/10 bg-white p-5">
            <h3 className="text-sm font-black uppercase tracking-[0.14em] text-ink/45">{t("Why it connects")}</h3>
            <p className="mt-3 text-sm leading-6 text-ink/65">
              {t("K-Wave treats culture as a network. A drama can lead to an OST, a song can lead to an idol group, and a food page can lead to everyday Korean habits.")}</p>
              <button
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-3 text-sm font-black text-white transition hover:bg-coral"
                onClick={() => onAsk(item)}
              >
                <MessageCircle className="h-4 w-4" />
                {t("Ask about this")}</button>
          </aside>
        </div>
        </>}
      </div>
      <ScrollToTop container={dialog} active={!suspended} resetKey={`${item.id}:${actorId ?? ''}`} />
    </div>
    </>, document.body
  );
}

const OTT_BUTTON_LABELS: Record<NonNullable<VideoContent['ottLinks']>[number]['provider'], string> = { netflix: 'Watch on Netflix', disney: 'Watch on Disney+' };

function VideoDetails({
  item,
  language,
  allContent,
  onOpenRelated,
  onActor,
}: {
  item: VideoContent;
  language: Language;
  allContent: KWaveContent[];
  onOpenRelated: (item: KWaveContent) => void;
  onActor: (actorId: number) => void;
}) {
  const t = useUI();
  return (
    <div className="space-y-8">
      <InfoGrid
        items={[
          ['Year', item.year ? String(item.year) : ''],
          ['Director', item.director],
          ['Streaming', item.streaming.join(', ')],
          ['Seasons', item.seasonCount != null && item.seasonCount > 0 ? String(item.seasonCount) : ''],
          ['Episodes', item.totalEpisodes != null && item.totalEpisodes > 0 ? String(item.totalEpisodes) : ''],
        ]}
      />
      {item.ottLinks && item.ottLinks.length > 0 && <div className="flex flex-wrap gap-3">{item.ottLinks.map(link => <ExternalButton key={link.provider} href={link.url} label={OTT_BUTTON_LABELS[link.provider]} icon="play" />)}</div>}
      {item.voteAverage != null && (item.voteCount ?? 0) > 0 && <p className="text-sm font-semibold text-sea">{item.voteAverage.toFixed(1)} / 10 · {item.voteCount?.toLocaleString()} {t("votes")}</p>}
      {item.culturalBackground && <section><h3 className="text-lg font-black">{t("Cultural background")}</h3><p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink/65">{item.culturalBackground}</p></section>}
      {item.kind === 'drama' && (item.seasons?.length ?? 0) > 0 && <section><h3 className="text-lg font-black">{language === 'ja' ? 'シーズン' : language === 'zh' ? '季数' : t("Seasons")}</h3><ul className="mt-3 divide-y divide-ink/10">{item.seasons?.map(season => <li key={season.number} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm"><span className="font-bold">{seasonLabel(season, language)}</span><span className="text-ink/60">{[season.episodes != null ? `${season.episodes} ${language === 'ja' ? '話' : language === 'zh' ? '集' : 'episodes'}` : '', season.airDate || ''].filter(Boolean).join(' · ')}</span></li>)}</ul></section>}
      <People title={t("Cast")} people={item.cast} onActor={onActor} />
      {item.famousLines && item.famousLines.length > 0 ? (
        <div>
          <h3 className="flex items-center gap-2 text-lg font-black text-ink">
            <Quote className="h-5 w-5 text-coral" />
            {t("Famous Lines")}</h3>
          <div className="mt-4 space-y-3">
            {item.famousLines.map((line) => (
              <blockquote key={line} className="rounded-lg bg-white p-4 text-sm font-semibold leading-7 text-ink/70">
                {line}
              </blockquote>
            ))}
          </div>
        </div>
      ) : null}
      <VideoConnections key={`${item.id}:${language}:osts`} item={item} kind="osts" language={language} allContent={allContent} onOpen={onOpenRelated} />
      <FoodSceneConnections item={item} language={language} onOpen={onOpenRelated} />
      <FilmingLocations item={item} />
      <VideoConnections key={`${item.id}:${language}:related`} item={item} kind="related" language={language} allContent={allContent} onOpen={onOpenRelated} />
    </div>
  );
}

function SongDetails({
  item,
  allContent,
  onOpenRelated,
  language,
}: {
  item: SongContent;
  language: Language;
  allContent: KWaveContent[];
  onOpenRelated: (item: KWaveContent) => void;
}) {
  const t = useUI();
  const ostConnections = useSongOstConnections(Number(item.id.replace(/^song-/, '')), language);
  const facts: Array<[string, string]> = [
    ['Artist', item.artist],
    ['Album', item.album],
    ['Release', item.releaseYear ? String(item.releaseYear) : ''],
    ['Release type', item.recordType || ''],
    ['Duration', item.trackSeconds && item.trackSeconds > 0 ? `${Math.floor(item.trackSeconds / 60)}:${String(item.trackSeconds % 60).padStart(2, '0')}` : ''],
    ['Featuring', item.featuring || ''],
  ];
  return (
    <div className="space-y-8">
      <SongPreview key={`${item.id}:${item.previewUrl}`} url={item.previewUrl} title={item.title} language={language} fullSongUrl={appleMusicSongUrl(item.itunesTrackId)} />
      <SongOstOf state={ostConnections} language={language} onOpen={onOpenRelated} />
      <InfoGrid items={facts.filter(([, value]) => Boolean(value))} />
      <ArtistOsts key={`artist-osts:${item.id}`} state={ostConnections} artist={item.artist} language={language} onOpen={onOpenRelated} />
      <RelatedItems
        title={t("Related Idol")}
        ids={item.relatedIdolIds}
        allContent={[...(item.connectedItems ?? []), ...allContent]}
        icon={<Users className="h-4 w-4" />}
        onOpen={onOpenRelated}
      />
      {item.challengeUrl ? <ExternalButton href={item.challengeUrl} label={t("Open challenge link")} icon="play" /> : null}
    </div>
  );
}

function IdolDetails({
  item,
  language,
  allContent,
  onOpenRelated,
}: {
  item: IdolContent;
  language: Language;
  allContent: KWaveContent[];
  onOpenRelated: (item: KWaveContent) => void;
}) {
  const t = useUI();
  const members = [...item.members.filter(person => person.soloArtistId), ...item.members.filter(person => !person.soloArtistId)];
  const facts: Array<[string, string]> = [
    ['Debut', item.debutYear ? String(item.debutYear) : ''],
    ['Generation', item.generationName || item.generation || ''],
    ['Agency', item.agency || ''],
    ['Fandom', item.fandomName || ''],
    ['Tracks', item.trackTotal != null ? item.trackTotal.toLocaleString() : ''],
  ];
  return (
    <div className="space-y-8">
      <InfoGrid items={facts.filter(([, value]) => Boolean(value))} />
      <div className="flex flex-wrap gap-3">
        {item.instagramUrl ? <ExternalButton href={item.instagramUrl} label={t("Instagram")} icon="instagram" /> : null}
        {item.challengeUrl ? <ExternalButton href={item.challengeUrl} label={t("Challenge video")} icon="play" /> : null}
      </div>
      {item.fandomCulture && <section><h3 className="text-lg font-black">{t("Fandom culture")}</h3><p className="mt-3 whitespace-pre-line text-sm leading-7 text-ink/65">{item.fandomCulture}</p></section>}
      {item.isGroup === false && <ArtistGroups key={`${item.id}:${language}`} artistId={Number(item.id.split('-').pop())} language={language} onOpen={onOpenRelated} />}
      <People title={t("Members")} people={members} onArtist={person => {
        if (person.soloArtistId) onOpenRelated({ ...detailSeed(`artist-${person.soloArtistId}`), title: person.name, imageUrl: person.imageUrl });
      }} />
      <RelatedItems
        title={t("Songs")}
        ids={item.relatedSongIds}
        initialLimit={6}
        key={`songs:${item.id}`}
        allContent={[...(item.connectedItems ?? []), ...allContent]}
        icon={<Music2 className="h-4 w-4" />}
        onOpen={onOpenRelated}
      />
      <SimilarArtists key={`similar:${item.id}`} item={item} onOpen={onOpenRelated} />
    </div>
  );
}

function FoodDetails({ item }: { item: FoodContent }) {
  const t = useUI();
  return (
    <div className="space-y-8">
      <InfoGrid
        items={[
          ['Cook Time', item.cookTime || ''],
          ['Difficulty', item.difficulty || ''],
        ]}
      />
      <div>
        <h3 className="text-lg font-black text-ink">{t("Ingredients")}</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {item.ingredients.map((ingredient) => (
            <span key={ingredient} className="rounded-full bg-white px-3 py-2 text-sm font-bold text-ink/65">
              {ingredient}
            </span>
          ))}
        </div>
      </div>
      <div>
        <h3 className="text-lg font-black text-ink">{t("Simple Recipe")}</h3>
        <ol className="mt-3 space-y-3">
          {item.steps.map((step, index) => (
            <li key={step} className="flex gap-3 rounded-lg bg-white p-4 text-sm leading-6 text-ink/70">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-citron text-xs font-black text-ink">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function InfoGrid({ items }: { items: Array<[string, string]> }) {
  const t = useUI();
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.filter(([, value]) => value && !['Not available', 'N/A'].includes(value.trim())).map(([label, value]) => (
        <div key={label} className="rounded-lg bg-white p-4">
          <p className="text-xs font-black uppercase tracking-[0.14em] text-ink/40">{t(label)}</p>
          <p className="mt-2 text-sm font-bold text-ink">{value || 'Not available'}</p>
        </div>
      ))}
    </div>
  );
}

function People({ title, people, onActor, onArtist }: { title: string; people: Person[]; onActor?: (actorId: number) => void; onArtist?: (person: Person) => void }) {
  const t = useUI();
  return (
    <div>
      <h3 className="text-lg font-black text-ink">{t(title)}</h3>
      {people.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {people.map((person) => person.soloArtistId && onArtist ? <button key={person.name} type="button" onClick={() => onArtist(person)} className="flex min-w-0 items-center gap-3 rounded-lg bg-white p-3 text-left transition hover:bg-sea/10">
            <ContentImage className="h-16 w-16 shrink-0 rounded-lg object-cover" src={person.imageUrl} alt="" />
            <span className="min-w-0 flex-1"><span className="block break-words text-sm font-black text-sea">{person.name}</span><span className="mt-1 block text-xs font-semibold leading-5 text-ink/55">{t(person.role)}</span></span>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-sea" aria-hidden="true" />
          </button> : (
            <div key={person.name} className="flex items-center gap-3 rounded-lg bg-white p-3">
              <ContentImage className="h-16 w-16 rounded-lg object-cover" src={person.imageUrl} alt="" />
              <div className="min-w-0">
                {person.actorId && onActor ? <button className="min-h-11 text-left text-sm font-black text-sea underline" onClick={() => onActor(person.actorId!)}>{person.name}</button> : <p className="truncate text-sm font-black text-ink">{person.name}</p>}
                <p className="mt-1 text-xs font-semibold leading-5 text-ink/55">{t(person.role)}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-white p-4 text-sm text-ink/55">{title === 'Members' ? t("No member information is available yet.") : t("No cast information is available yet.")}</p>
      )}
    </div>
  );
}

function RelatedItems({
  title,
  ids,
  allContent,
  icon,
  onOpen,
  initialLimit,
}: {
  title: string;
  ids: string[];
  allContent: KWaveContent[];
  icon: React.ReactNode;
  onOpen: (item: KWaveContent) => void;
  initialLimit?: number;
}) {
  const t = useUI();
  const [visible, setVisible] = useState(initialLimit ?? Number.MAX_SAFE_INTEGER);
  const relatedItems = ids.map((id) => allContent.find((content) => content.id === id)).filter(Boolean) as KWaveContent[];

  return (
    <div>
      <h3 className="text-lg font-black text-ink">{title}</h3>
      {relatedItems.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {relatedItems.slice(0, visible).map((related) => (
            <button
              key={related.id}
              className="flex items-center gap-3 rounded-lg bg-white p-3 text-left transition hover:bg-sea hover:text-white"
              onClick={() => onOpen(related)}
            >
              <ContentImage className="h-16 w-16 rounded-lg object-cover" src={related.imageUrl} alt="" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-xs font-black uppercase opacity-60">
                  {icon}
                  {related.kind}
                </span>
                <span className="mt-1 block truncate text-sm font-black">{related.title}</span>
              </span>
              <Link2 className="h-4 w-4 shrink-0" />
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-lg bg-white p-4 text-sm text-ink/55">{t("No connected item is available yet.")}</p>
      )}
      {initialLimit && relatedItems.length > initialLimit && <div className="mt-3 flex flex-wrap gap-4">
        {visible < relatedItems.length && <button onClick={() => setVisible(value => value + initialLimit)} className="min-h-11 text-sm font-bold text-sea">{t('Load more')} ({Math.min(initialLimit, relatedItems.length - visible)})</button>}
        {visible > initialLimit && <button onClick={() => setVisible(initialLimit)} className="min-h-11 text-sm font-bold text-ink/60">{t('Show less')}</button>}
      </div>}
    </div>
  );
}

function ExternalButton({ href, label, icon }: { href: string; label: string; icon: 'instagram' | 'play' }) {
  const t = useUI();
  const Icon = icon === 'instagram' ? Instagram : Play;
  let safeHref: string;
  try { const url = new URL(href); if (!['http:', 'https:'].includes(url.protocol)) return null; safeHref = url.href; } catch { return null; }

  return (
    <a
      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-black text-white transition hover:bg-coral"
      href={safeHref}
      target="_blank"
      rel="noopener noreferrer"
    >
      <Icon className="h-4 w-4" />
      {t(label)}
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  );
}
