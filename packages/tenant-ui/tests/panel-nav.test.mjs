import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { UserRole } from '@belleza-ya/shared';
import { buildWeek, getPanelSections, resolvePanelView } from '../dist/index.js';

describe('Panel navigation', () => {
  it('never opens an owner-only view for staff', () => {
    for (const view of ['roster', 'business', 'catalog', 'supplies', 'assets', 'expenses', 'settings', 'reviews']) {
      assert.equal(resolvePanelView(UserRole.STAFF, view).view, 'agenda');
      assert.equal(resolvePanelView(UserRole.OWNER, view).view, view);
    }
  });

  it('lets a manager run the shop without opening money or settings', () => {
    for (const view of ['roster', 'blocks', 'supplies']) assert.equal(resolvePanelView(UserRole.MANAGER, view).view, view);
    for (const view of ['business', 'catalog', 'assets', 'expenses', 'settings', 'reviews']) {
      assert.equal(resolvePanelView(UserRole.MANAGER, view).view, 'agenda');
    }
  });

  it('keeps every view inside exactly one section', () => {
    for (const role of [UserRole.OWNER, UserRole.MANAGER, UserRole.STAFF]) {
      const ids = getPanelSections(role).flatMap((s) => s.views.map((v) => v.id));
      assert.equal(new Set(ids).size, ids.length);
    }
  });

  it('builds a Monday-first week across month and year boundaries', () => {
    assert.deepEqual(buildWeek('2027-01-01'), [
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ]);
    assert.equal(buildWeek('2026-12-27')[0], '2026-12-21');
  });
});
