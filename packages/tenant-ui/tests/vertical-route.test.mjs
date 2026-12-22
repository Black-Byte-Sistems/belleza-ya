import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BusinessVertical } from '@belleza-ya/shared';
import {
  buildMonthGrid,
  buildTenantBioUrl,
  computeNicheCameraTransform,
  describePlatformLabel,
  detectDevicePlatform,
  extractSubdomainTenantSlug,
  formatSelectedDayHeading,
  IDENTITY_CAMERA,
  resolveInstallTargets,
  resolvePublicAssetUrl,
  resolveVerticalRoute,
  setAppBaseUrl,
  shiftDateKey,
} from '../dist/index.js';

describe('Multi-tenant URL & Platform Install resolution', () => {
  it('resolves local .localhost and custom wildcard subdomains while ignoring reserved prefixes', () => {
    assert.equal(extractSubdomainTenantSlug('barberia-la-esquina.localhost'), 'barberia-la-esquina');
    assert.equal(extractSubdomainTenantSlug('atelier-luna.bellezaya.co', 'bellezaya.co'), 'atelier-luna');
    assert.equal(extractSubdomainTenantSlug('www.bellezaya.co', 'bellezaya.co'), null);
    assert.equal(extractSubdomainTenantSlug('barberia.bellezaya.co', 'bellezaya.co'), null);
    assert.equal(extractSubdomainTenantSlug('127.0.0.1', 'bellezaya.co'), null);
    assert.equal(extractSubdomainTenantSlug('belleza-ya-preview.vercel.app', 'bellezaya.co'), null);
  });

  it('shares a link that opens both on an own domain and under a subpath', () => {
    try {
      assert.equal(buildTenantBioUrl('mi-negocio', BusinessVertical.BARBER), '/mi-negocio');
      setAppBaseUrl('/belleza-ya/barberia/');
      assert.equal(buildTenantBioUrl('mi-negocio', BusinessVertical.BARBER), '/belleza-ya/barberia/#/b/mi-negocio');
    } finally {
      setAppBaseUrl('/');
    }
  });

  it('resolves clean HTML5 paths (/slug, /slug/panel, /resena/tok) alongside legacy hashes', () => {
    const cleanClient = resolveVerticalRoute({
      pathname: '/barberia-la-esquina',
      hash: '',
      search: '',
      hostname: 'agenda.bellezaya.co',
    });
    assert.equal(cleanClient.view, 'client');
    assert.equal(cleanClient.tenantSlug, 'barberia-la-esquina');

    const cleanPanel = resolveVerticalRoute({
      pathname: '/atelier-luna-nails/panel',
      hash: '',
      search: '',
      hostname: '127.0.0.1',
    });
    assert.equal(cleanPanel.view, 'panel');
    assert.equal(cleanPanel.tenantSlug, 'atelier-luna-nails');

    const subWithReview = resolveVerticalRoute(
      {
        pathname: '/resena/rv-token-9',
        hash: '',
        search: '',
        hostname: 'barberia-la-esquina.bellezaya.co',
      },
      'bellezaya.co',
    );
    assert.equal(subWithReview.view, 'review');
    assert.equal(subWithReview.reviewToken, 'rv-token-9');
    assert.equal(subWithReview.tenantSlug, 'barberia-la-esquina');

    const legacyHash = resolveVerticalRoute({
      pathname: '/',
      hash: '#/b/studio-corte-real',
      search: '',
      hostname: '127.0.0.1',
    });
    assert.equal(legacyHash.view, 'client');
    assert.equal(legacyHash.tenantSlug, 'studio-corte-real');
  });

  it('detects Android, iPhone/iPad iOS, Windows, and macOS platforms and sanitizes install URLs', () => {
    assert.equal(detectDevicePlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/126.0', 5), 'android');
    assert.equal(detectDevicePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', 5), 'ios');
    assert.equal(detectDevicePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5), 'ios');
    assert.equal(detectDevicePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 0), 'windows');
    assert.equal(detectDevicePlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0), 'macos');
    assert.match(describePlatformLabel('ios'), /iPhone/);

    const resolved = resolveInstallTargets(BusinessVertical.BARBER, {
      VITE_PLAY_STORE_BARBERIA_URL: 'https://play.google.com/store/apps/details?id=co.bellezaya.barber',
      VITE_WINDOWS_EXE_URL: 'javascript:alert(1)',
    });
    assert.equal(resolved.playStoreUrl, 'https://play.google.com/store/apps/details?id=co.bellezaya.barber');
    assert.equal(resolved.windowsExeUrl, null);
  });

  it('computes PUFFLE dolly camera zoom transforms safely on desktop and mobile', () => {
    const stage = { left: 0, top: 0, width: 1000, height: 600 };
    const leftNiche = { left: 100, top: 120, width: 160, height: 250 };
    const desktopCam = computeNicheCameraTransform(stage, leftNiche, false);
    assert.ok(desktopCam.scale > 1.1 && desktopCam.scale <= 2.15);
    assert.ok(desktopCam.tx > 0, 'left niche shifts right into desktop focal zone');

    const mobileStage = { left: 0, top: 0, width: 390, height: 560 };
    const mobileNiche = { left: 140, top: 180, width: 110, height: 170 };
    const mobileCam = computeNicheCameraTransform(mobileStage, mobileNiche, true);
    assert.ok(mobileCam.scale > 1.1);
    assert.ok(mobileCam.ty < 0, 'mobile niche lifts into upper focal zone above detail panel');

    assert.deepEqual(computeNicheCameraTransform({ left: 0, top: 0, width: 0, height: 0 }, leftNiche, false), IDENTITY_CAMERA);
  });

  it('builds Monday-first monthly calendar grids and formats relative day headings', () => {
    const grid = buildMonthGrid(2026, 11); // Dec 2026
    assert.equal(grid.length % 7, 0);
    assert.ok(grid.some((c) => c.dateKey === '2026-12-21' && c.inCurrentMonth));
    assert.equal(shiftDateKey('2026-12-21', -1), '2026-12-20');
    assert.equal(shiftDateKey('2026-12-31', 1), '2027-01-01');
    assert.match(formatSelectedDayHeading('2026-12-21', '2026-12-21'), /^Hoy ·/);
    assert.match(formatSelectedDayHeading('2026-12-20', '2026-12-21'), /^Ayer ·/);
    assert.match(formatSelectedDayHeading('2026-12-22', '2026-12-21'), /^Mañana ·/);
  });

  it('strips GitHub Pages subpath base URLs and prefixes bundled /media/ assets', () => {
    setAppBaseUrl('/belleza-ya/barberia/');
    try {
      const rootPages = resolveVerticalRoute({
        pathname: '/belleza-ya/barberia/',
        hash: '',
        search: '',
        hostname: 'black-byte-sistems.github.io',
      });
      assert.equal(rootPages.view, 'client');
      assert.equal(rootPages.tenantSlug, null);

      const hashSlug = resolveVerticalRoute({
        pathname: '/belleza-ya/barberia/',
        hash: '#/b/barberia-la-esquina',
        search: '',
        hostname: 'black-byte-sistems.github.io',
      });
      assert.equal(hashSlug.view, 'client');
      assert.equal(hashSlug.tenantSlug, 'barberia-la-esquina');

      assert.equal(resolvePublicAssetUrl('/media/staff/andres.jpg'), '/belleza-ya/barberia/media/staff/andres.jpg');
      assert.equal(resolvePublicAssetUrl('https://cdn.example.com/photo.jpg'), 'https://cdn.example.com/photo.jpg');
    } finally {
      setAppBaseUrl('/');
    }
  });
});
