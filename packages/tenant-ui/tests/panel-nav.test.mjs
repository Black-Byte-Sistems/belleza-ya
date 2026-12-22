import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildWeek, getPanelSections, resolvePanelView } from '../dist/index.js';

describe('Panel navigation', () => {
  it('never opens an owner-only view for staff', () => {
    for (const view of ['roster', 'business', 'catalog', 'supplies', 'assets', 'expenses', 'settings', 'reviews']) {
      assert.equal(resolvePanelView(false, view).view, 'agenda');
      assert.equal(resolvePanelView(true, view).view, view);
    }
  });

  it('keeps every view inside exactly one section', () => {
    for (const isOwner of [true, false]) {
      const ids = getPanelSections(isOwner).flatMap((s) => s.views.map((v) => v.id));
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
