import { useCallback, useEffect, useRef, useState } from 'react';
import { detailHistory, readDetailHistory, readRoute, routeHash, withoutDetail, type Route } from '../utils/navigation';
import { readState, writeState } from '../utils/browserState';

export function useNavigation() {
  const [route, setRoute] = useState(readRoute);
  const closing = useRef<Route | null>(null);
  const navigate = useCallback((next: Route, replace = false) => {
    const old = readRoute();
    if (!old.detail) writeState(`scroll:${old.view}`, window.scrollY);
    const hash = routeHash(next);
    if (window.location.hash !== hash) window.history[replace ? 'replaceState' : 'pushState'](detailHistory(next, old, window.history.state, replace), '', hash);
    setRoute(next);
  }, []);
  const closeDetails = useCallback(() => {
    if (closing.current) return;
    const current = readRoute();
    const { depth, origin } = readDetailHistory(current, window.history.state);
    if (depth > 0 && depth < window.history.length) {
      closing.current = origin;
      window.history.go(-depth);
    } else navigate(origin, true);
  }, [navigate]);
  const backDetail = useCallback(() => {
    const current = readRoute();
    const { depth } = readDetailHistory(current, window.history.state);
    if (depth > 0 && depth < window.history.length) window.history.back();
    else navigate(current.actorId ? { ...current, actorId: undefined } : withoutDetail(current), true);
  }, [navigate]);
  useEffect(() => {
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    const update = () => {
      if (closing.current) {
        const origin = closing.current;
        closing.current = null;
        window.history.replaceState(detailHistory(origin, readRoute(), null, true), '', routeHash(origin));
        setRoute(origin);
      } else setRoute(readRoute());
    };
    window.addEventListener('popstate', update); window.addEventListener('hashchange', update);
    // Auth bootstrap may have sanitized a callback URL before these listeners were installed.
    update();
    const save = () => { const current = readRoute(); if (!current.detail) writeState(`scroll:${current.view}`, window.scrollY); };
    window.addEventListener('scroll', save, { passive: true });
    return () => { window.history.scrollRestoration = previousRestoration; window.removeEventListener('popstate', update); window.removeEventListener('hashchange', update); window.removeEventListener('scroll', save); };
  }, []);
  useEffect(() => {
    if (route.detail) return;
    const y = readState<number>(`scroll:${route.view}`, 0);
    let id: number; let attempt = 0; let cancelled = false;
    const cancel = () => { cancelled = true; };
    const restore = () => { if (cancelled) return; window.scrollTo({ top: y, behavior: 'instant' }); if (document.documentElement.scrollHeight - window.innerHeight < y && attempt++ < 20) id = window.setTimeout(restore, 150); };
    id = window.setTimeout(restore, 0);
    window.addEventListener('wheel', cancel, { passive: true }); window.addEventListener('touchstart', cancel, { passive: true }); window.addEventListener('keydown', cancel);
    return () => { window.clearTimeout(id); window.removeEventListener('wheel', cancel); window.removeEventListener('touchstart', cancel); window.removeEventListener('keydown', cancel); };
  }, [route.view, route.detail]);
  const canBackDetail = Boolean(route.actorId) || readDetailHistory(route, window.history.state).depth > 1;
  return { route, navigate, closeDetails, backDetail, canBackDetail };
}
