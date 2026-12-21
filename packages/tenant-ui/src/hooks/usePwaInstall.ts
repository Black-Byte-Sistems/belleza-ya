import { useCallback, useEffect, useMemo, useState } from 'react';
import type { BusinessVertical } from '@belleza-ya/shared';
import {
  describePlatformLabel,
  detectDevicePlatform,
  resolveInstallTargets,
  type DevicePlatform,
  type PlatformInstallTargets,
} from '../services/install-platform.js';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: readonly string[];
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaInstallState {
  readonly platform: DevicePlatform;
  readonly platformLabel: string;
  readonly canInstall: boolean;
  readonly isInstalled: boolean;
  readonly isIos: boolean;
  readonly targets: PlatformInstallTargets;
  readonly promptInstall: () => Promise<boolean>;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const mediaMatch = window.matchMedia('(display-mode: standalone)').matches;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return mediaMatch || Boolean(nav.standalone);
}

export function usePwaInstall(vertical?: BusinessVertical): PwaInstallState {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(detectStandalone);
  const [platform] = useState<DevicePlatform>(() => detectDevicePlatform());
  const targets = useMemo(() => resolveInstallTargets(vertical), [vertical]);

  useEffect(() => {
    const onPrompt = (event: Event): void => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = (): void => {
      setDeferred(null);
      setIsInstalled(true);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<boolean> => {
    if (!deferred) return false;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    setDeferred(null);
    if (choice.outcome === 'accepted') {
      setIsInstalled(true);
      return true;
    }
    return false;
  }, [deferred]);

  return {
    platform,
    platformLabel: describePlatformLabel(platform),
    canInstall: deferred !== null && !isInstalled,
    isInstalled,
    isIos: platform === 'ios',
    targets,
    promptInstall,
  };
}
