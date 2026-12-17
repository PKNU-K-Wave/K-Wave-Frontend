import { useCallback, useLayoutEffect, type RefObject } from 'react';
import { readRoute } from '../utils/navigation';

export function detailScrollTop(state: unknown): number {
  const value = state && typeof state === 'object' && 'detailScrollTop' in state ? state.detailScrollTop : undefined;
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 10_000_000 ? value : 0;
}

export function useDetailScroll(dialog: RefObject<HTMLDivElement>, itemId: string | undefined, actorId: number | null) {
  const save = useCallback(() => {
    const current = readRoute();
    if (!dialog.current || current.detail !== itemId || (current.actorId ?? null) !== actorId) return;
    const top = dialog.current.scrollTop;
    if (window.history.state?.detailScrollTop === top) return;
    try { window.history.replaceState({ ...window.history.state, detailScrollTop: top }, ''); }
    catch { /* Some browsers limit history writes during rapid scrolling. */ }
  }, [dialog, itemId, actorId]);

  useLayoutEffect(() => {
    const node = dialog.current;
    const current = readRoute();
    if (!node || !itemId || current.detail !== itemId || (current.actorId ?? null) !== actorId) return;
    const target = detailScrollTop(window.history.state);
    let restoring = target > 0;
    node.scrollTop = target;
    // Details, filmography and images may arrive after the history entry is restored.
    const restore = () => { if (restoring) node.scrollTop = target; };
    let pending: number | undefined;
    const cancel = () => { if (restoring) { restoring = false; save(); } };
    const scroll = () => {
      if (restoring || pending !== undefined) return;
      pending = window.setTimeout(() => { pending = undefined; save(); }, 500);
    };
    const keydown = (event: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Tab', 'Enter'].includes(event.key)) cancel();
    };
    const observer = new ResizeObserver(restore);
    if (node.firstElementChild) observer.observe(node.firstElementChild);
    node.addEventListener('scroll', scroll, { passive: true });
    node.addEventListener('wheel', cancel, { passive: true });
    node.addEventListener('touchstart', cancel, { passive: true });
    node.addEventListener('pointerdown', cancel, { passive: true });
    node.addEventListener('keydown', keydown);
    const timer = window.setTimeout(cancel, 15_000);
    return () => {
      window.clearTimeout(timer); window.clearTimeout(pending); observer.disconnect();
      node.removeEventListener('scroll', scroll); node.removeEventListener('wheel', cancel);
      node.removeEventListener('touchstart', cancel); node.removeEventListener('pointerdown', cancel);
      node.removeEventListener('keydown', keydown);
    };
  }, [dialog, itemId, actorId, save]);
  return save;
}
