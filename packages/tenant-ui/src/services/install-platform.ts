import { BusinessVertical } from '@belleza-ya/shared';

export type DevicePlatform = 'android' | 'ios' | 'windows' | 'macos' | 'desktop';

export interface PlatformInstallTargets {
  readonly playStoreUrl: string | null;
  readonly windowsExeUrl: string | null;
}

export function detectDevicePlatform(
  userAgent: string = typeof navigator !== 'undefined' ? navigator.userAgent : '',
  maxTouchPoints: number = typeof navigator !== 'undefined' ? navigator.maxTouchPoints ?? 0 : 0,
): DevicePlatform {
  const ua = userAgent.toLowerCase();
  if (/iphone|ipod/.test(ua)) return 'ios';
  if (/ipad/.test(ua) || (/macintosh/.test(ua) && maxTouchPoints > 1)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/windows/.test(ua)) return 'windows';
  if (/macintosh|mac os x/.test(ua)) return 'macos';
  return 'desktop';
}

function sanitizeSafeHttpsUrl(raw: string | undefined): string | null {
  const trimmed = raw?.trim() ?? '';
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : null;
  } catch {
    return null;
  }
}

export function resolveInstallTargets(
  vertical?: BusinessVertical,
  envRecord: Record<string, string | undefined> | undefined =
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env,
): PlatformInstallTargets {
  const verticalStore =
    vertical === BusinessVertical.NAILS_BEAUTY
      ? envRecord?.VITE_PLAY_STORE_ESTETICA_URL
      : envRecord?.VITE_PLAY_STORE_BARBERIA_URL;

  const playStoreUrl = sanitizeSafeHttpsUrl(verticalStore) ?? sanitizeSafeHttpsUrl(envRecord?.VITE_PLAY_STORE_URL);
  const windowsExeUrl = sanitizeSafeHttpsUrl(envRecord?.VITE_WINDOWS_EXE_URL);
  return { playStoreUrl, windowsExeUrl };
}

export function describePlatformLabel(platform: DevicePlatform): string {
  switch (platform) {
    case 'android':
      return 'Android · Google Play & PWA';
    case 'ios':
      return 'iPhone / iPad · App Web Safari (PWA)';
    case 'windows':
      return 'PC Windows · App sin alertas + .exe';
    case 'macos':
      return 'Mac · App de escritorio (PWA)';
    default:
      return 'Escritorio · App instalable (PWA)';
  }
}
