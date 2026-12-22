import { useCallback, useEffect, useState } from 'react';
import type { PanelView } from '../services/panel-nav.js';

function readHistoryView(state: unknown): PanelView {
  return (state as { panelView?: PanelView } | null)?.panelView ?? 'agenda';
}

/** Keeps the panel view in the browser history so the phone's back button returns to the previous screen. */
export function usePanelView() {
  const [view, setView] = useState<PanelView>(() => readHistoryView(window.history.state));

  useEffect(() => {
    const handlePop = (ev: PopStateEvent): void => setView(readHistoryView(ev.state));
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  const openView = useCallback((next: PanelView): void => {
    if (readHistoryView(window.history.state) !== next) {
      window.history.pushState({ panelView: next }, '');
    }
    setView(next);
    window.scrollTo({ top: 0 });
  }, []);

  const resetView = useCallback((): void => {
    window.history.replaceState(null, '');
    setView('agenda');
  }, []);

  return { view, openView, resetView };
}
