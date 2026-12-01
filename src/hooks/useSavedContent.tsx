import { useEffect, useRef, useState, type ReactNode } from 'react';
import { changeFavorite, fetchFavorites } from '../api/backend';
import { withAccessToken } from '../api/auth';
import { readSaved, writeSaved, favoriteId } from '../utils/savedContent';
import type { KWaveContent } from '../types/content';
import { SavedContentContext as Context } from './savedContentContext';
import { readState, writeState } from '../utils/browserState';
import { FavoriteError } from '../components/FavoriteError';
import type { Route } from '../utils/navigation';

export function SavedContentProvider({ userId, onLogin, children, returnRoute, detailOpen = false }: { userId?: number; onLogin: () => void; children: ReactNode; returnRoute: Route; detailOpen?: boolean }) {
  const [items, setItems] = useState<KWaveContent[]>([]);
  const [ready, setReady] = useState(!userId);
  const [loading, setLoading] = useState(Boolean(userId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const session = useRef<AbortController | null>(null);
  const writing = useRef(false);
  const failedChange = useRef<{ item: KWaveContent; add: boolean } | null>(null);

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    session.current = controller;
    const { signal } = controller;
    setReady(false); setLoading(true); setError(null); setBusy(false); writing.current = false; failedChange.current = null;
    const load = async () => {
      const list = await withAccessToken(token => fetchFavorites(token, signal));
      const ids = new Set(list.map(favoriteId));
      const legacy = readSaved(userId);
      const moved = new Set<number>();
      const pending = readState<{ item: KWaveContent; createdAt: number } | null>('save-intent', null);
      const pendingId = pending && pending.createdAt <= Date.now() && Date.now() - pending.createdAt <= 30 * 60_000 ? favoriteId(pending.item) : undefined;
      const candidates = new Map(legacy.flatMap(item => {
        const id = favoriteId(item);
        return id ? [[id, item] as const] : [];
      }).reverse());
      if (pending && pendingId) candidates.set(pendingId, pending.item);
      let migrationFailed = false;
      for (const [id, item] of candidates) {
        if (signal.aborted) return;
        try {
          if (!ids.has(id)) {
            await withAccessToken(token => changeFavorite(id, true, token, signal));
            ids.add(id);
            list.unshift(item);
          }
          moved.add(id);
        } catch {
          if (signal.aborted) return;
          migrationFailed = true;
        }
      }
      if (signal.aborted) return;
      if (moved.size) {
        try { writeSaved(userId, readSaved(userId).filter(item => !moved.has(favoriteId(item) ?? 0))); }
        catch { /* The server already has the migrated items. */ }
      }
      if (pending && (!pendingId || moved.has(pendingId))) writeState('save-intent', null);
      setItems(list); setReady(true);
      if (migrationFailed) setError('Some saved titles could not be transferred.');
    };
    void load().catch(() => { if (!signal.aborted) setError('Could not load favorites.'); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId, retry]);

  const applyChange = async (item: KWaveContent, add: boolean, reconcile = false) => {
    const id = favoriteId(item);
    if (!id) return;
    const signal = session.current?.signal;
    if (loading || writing.current || !signal || signal.aborted) return;
    writing.current = true; setBusy(true); setError(null);
    try {
      // A timed-out write may already have reached the server. Reconcile before retrying it.
      const list = reconcile ? await withAccessToken(token => fetchFavorites(token, signal)) : items;
      const present = list.some(saved => favoriteId(saved) === id);
      if (present !== add) await withAccessToken(token => changeFavorite(id, add, token, signal));
      if (!signal.aborted) {
        setItems(add ? present ? list : [item, ...list] : list.filter(saved => favoriteId(saved) !== id));
        failedChange.current = null;
        // A confirmed write is usable even when the initial collection read failed.
        if (!ready) setRetry(value => value + 1);
      }
    } catch {
      if (!signal.aborted) { failedChange.current = { item, add }; setError('Could not update favorites.'); }
    } finally {
      if (!signal.aborted) { writing.current = false; setBusy(false); }
    }
  };
  const toggle = (item: KWaveContent) => {
    if (!favoriteId(item)) return;
    if (!userId) { writeState('save-intent', { item, route: returnRoute, createdAt: Date.now() }); onLogin(); return; }
    void applyChange(item, !items.some(saved => favoriteId(saved) === favoriteId(item)));
  };
  const retryError = () => {
    const change = failedChange.current;
    if (change) void applyChange(change.item, change.add, true);
    else setRetry(value => value + 1);
  };
  return <Context.Provider value={{ items, ready, error, toggle, loading, busy: busy || loading, retrying: loading || busy, signedIn: Boolean(userId), retry: retryError, dismiss: () => { if (error !== 'Could not load favorites.') setError(null); } }}>
    {children}
    {!detailOpen && <FavoriteError />}
  </Context.Provider>;
}
