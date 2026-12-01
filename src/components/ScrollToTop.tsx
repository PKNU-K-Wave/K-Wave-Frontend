import { useEffect, useState, type RefObject } from 'react';
import { ArrowUp } from 'lucide-react';
import { useUI } from '../utils/ui';

export function ScrollToTop({ container, active = true, resetKey }: { container?: RefObject<HTMLDivElement>; active?: boolean; resetKey?: string }) {
  const t = useUI();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    if (!active) return;
    const element = container?.current;
    const target = element ?? window;
    const position = () => element ? element.scrollTop : window.scrollY;
    let previous = position();
    let upward = 0;
    let downward = 0;
    const onScroll = () => {
      const current = Math.max(0, position());
      const delta = current - previous;
      previous = current;
      if (current <= (element ? element.clientHeight : window.innerHeight)) {
        upward = downward = 0;
        setVisible(false);
      } else if (delta < 0) {
        downward = 0;
        upward -= delta;
        if (upward >= 48) setVisible(true);
      } else if (delta > 0) {
        upward = 0;
        downward += delta;
        if (downward >= 8) setVisible(false);
      }
    };
    target.addEventListener('scroll', onScroll, { passive: true });
    return () => target.removeEventListener('scroll', onScroll);
  }, [active, container, resetKey]);
  if (!active || !visible) return null;
  return <button type="button" className={`fixed z-[60] grid h-11 w-11 place-items-center rounded-full border border-ink/10 text-ink shadow-md backdrop-blur transition-colors ${container ? 'bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 bg-white/70 hover:bg-white/95 focus-visible:bg-white/95' : 'bottom-[calc(6.5rem+env(safe-area-inset-bottom))] left-4 bg-white/95 hover:bg-ink/5 md:bottom-6'}`} aria-label={t('Back to top')} title={t('Back to top')} onClick={event => {
    event.stopPropagation();
    const target = container?.current ?? window;
    target.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    setVisible(false);
  }}><ArrowUp className="h-5 w-5" aria-hidden="true" /></button>;
}
