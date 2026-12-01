import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { detailHistory, readDetailHistory, readRoute, routeHash, withoutDetail, type Route } from '../utils/navigation';

export function useNavigation() {
  const [route, setRoute] = useState(readRoute);
  const closing = useRef<Route | null>(null);
  const navigate = useCallback((next: Route, replace = false) => {
    const old = readRoute();
    const hash = routeHash(next);
    if (window.location.hash !== hash) window.history[replace ? 'replaceState' : 'pushState'](detailHistory(next, old, window.history.state, replace), '', hash);
    setRoute(next);
    if (!next.detail) window.scrollTo({ top: 0, behavior: 'instant' });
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
    return () => { window.history.scrollRestoration = previousRestoration; window.removeEventListener('popstate', update); window.removeEventListener('hashchange', update); };
  }, []);
  const previousRoute = useRef<Route | null>(null);
  useLayoutEffect(() => {
    const previous = previousRoute.current;
    previousRoute.current = route;
    // Closing a detail keeps its underlying page; changing the page starts at the top.
    if (!route.detail && (!previous || previous.view !== route.view || previous.query !== route.query || previous.year !== route.year)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [route]);
  const canBackDetail = Boolean(route.actorId) || readDetailHistory(route, window.history.state).depth > 1;
  return { route, navigate, closeDetails, backDetail, canBackDetail };
}
