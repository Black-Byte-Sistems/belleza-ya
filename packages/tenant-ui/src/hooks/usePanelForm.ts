import { useEffect, useRef, useState } from 'react';

/** Open/closed state for list screens whose form only appears on demand. */
export function usePanelForm() {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (openKey === null) return;
    const form = formRef.current;
    form?.scrollIntoView({ block: 'start' });
    form?.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
  }, [openKey]);

  return {
    formRef,
    isOpen: openKey !== null,
    open: (key = 'new'): void => setOpenKey(key),
    close: (): void => setOpenKey(null),
  };
}
