import { describe, expect, it } from 'vitest';
import { bandIds, pillarIds, versionPattern, type Criterion } from '@/lib/schema';
import { criteriaSet2026_1 as set } from './2026.1';
import { criteriaSets, currentCriteriaSet } from './index';

/** Points each answer can earn, as the Pillar screens list them. */
function optionPoints(c: Criterion): [label: string, points: number][] {
  switch (c.input.kind) {
    case 'boolean':
      return [['No', 0], ['Yes', c.maxPoints]];
    case 'select':
      return c.input.options.map((o) => [o.label, o.points]);
    case 'number':
      return c.input.bands.map((b) => [`${b.min ?? ''}–${b.max ?? ''}`, b.points]);
  }
}

// What the mockup screens showed before the criteria moved to config (lib/mockData.ts on main).
const yesNo: [string, number][] = [['No', 0], ['Yes', 2]];
const mockup: [id: string, title: string, options: [string, number][]][] = [
  ['PA-01', 'Building orientation', [['Not considered', 0], ['Partly', 1], ['Fully', 2]]],
  ['PA-02', 'Natural cross-ventilation', [['None', 0], ['Some units', 1], ['All units', 2]]],
  ['PA-03', 'External shading', [['None', 0], ['Partial', 1], ['Full', 2]]],
  ['PA-04', 'Roof insulation', yesNo],
  ['PA-05', 'Daylighting', [['Limited', 0], ['Most rooms', 1], ['All rooms', 2]]],
  ['EE-01', 'Efficient lighting', [['None', 0], ['Common areas only', 1], ['Units and common areas', 2]]],
  ['EE-02', 'Efficient fans and air-conditioning', [['Not specified', 0], ['3-star', 1], ['4 to 5-star', 2]]],
  ['EE-03', 'Common-area lighting controls', yesNo],
  ['EE-04', 'Solar PV', [['None', 0], ['PV-ready', 1], ['Installed', 2]]],
  ['EE-05', 'Envelope heat gain (OTTV)', [['Not calculated', 0], ['Meets target', 1], ['Beats target', 2]]],
  ['WE-01', 'Water-efficient fittings', [['None', 0], ['Some', 1], ['All', 2]]],
  ['WE-02', 'Rainwater harvesting', yesNo],
  ['WE-03', 'Water sub-metering', yesNo],
  ['WE-04', 'Efficient irrigation', [['No', 0], ['Partial', 1], ['Yes', 2]]],
  ['SM-01', 'Industrialised Building System (IBS)', [['Below 50%', 0], ['50 to 70%', 1], ['Above 70%', 2]]],
  ['SM-02', 'Recycled or regional materials', [['None', 0], ['Some', 1], ['Significant', 2]]],
  ['SM-03', 'Low-VOC paints and adhesives', yesNo],
  ['SM-04', 'Eco-labelled products', [['None', 0], ['Some', 1], ['Several', 2]]],
  ['SM-05', 'Construction waste management', yesNo],
];

const idPrefix = { passive: 'PA', energy: 'EE', water: 'WE', materials: 'SM' } as const;

describe('criteria set 2026.1', () => {
  it('is version 2026.1, a draft, and the current set', () => {
    expect(set.version).toBe('2026.1');
    expect(set.version).toMatch(versionPattern);
    expect(set.status).toBe('draft');
    expect(currentCriteriaSet).toBe(set);
    expect(criteriaSets['2026.1']).toBe(set);
  });

  describe('pillars', () => {
    it('has each pillar exactly once, in step order', () => {
      expect(set.pillars.map((p) => p.id)).toEqual([...pillarIds]);
    });

    it('weights each pillar 25% (draft), summing to 1', () => {
      for (const p of set.pillars) expect(p.weight).toBe(0.25);
      expect(set.pillars.reduce((sum, p) => sum + p.weight, 0)).toBeCloseTo(1, 10);
    });

    it('gives every pillar a name, short name and intro', () => {
      for (const p of set.pillars) {
        expect(p.name.trim()).not.toBe('');
        expect(p.shortName.trim()).not.toBe('');
        expect(p.intro.trim()).not.toBe('');
      }
    });
  });

  describe('criteria', () => {
    it('has 19 criteria with unique IDs like "EE-03"', () => {
      const ids = set.criteria.map((c) => c.id);
      expect(ids).toHaveLength(19);
      expect(new Set(ids).size).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[A-Z]{2}-\d{2}$/);
    });

    it('puts every criterion in a pillar of the set, matching its ID prefix', () => {
      const pillars = new Set(set.pillars.map((p) => p.id));
      for (const c of set.criteria) {
        expect(pillars.has(c.pillar), c.id).toBe(true);
        expect(c.id.slice(0, 2), c.id).toBe(idPrefix[c.pillar]);
      }
    });

    it('gives every criterion a title, description and at least one source', () => {
      for (const c of set.criteria) {
        expect(c.title.trim(), c.id).not.toBe('');
        expect(c.description.trim(), c.id).not.toBe('');
        expect(c.sources.length, c.id).toBeGreaterThan(0);
        for (const s of c.sources) if (s.ref !== null) expect(s.ref.trim(), c.id).not.toBe('');
      }
    });

    describe('source refs (#28)', () => {
      it('lists GBI then GreenRE for every criterion, with no placeholders left', () => {
        for (const c of set.criteria) {
          expect(c.sources.map((s) => s.scheme), c.id).toEqual(['GBI', 'GreenRE']);
          for (const s of c.sources) expect(s.ref ?? '', c.id).not.toMatch(/\[ref\]/);
        }
      });

      it('cites at least one scheme for every criterion', () => {
        for (const c of set.criteria) expect(c.sources.some((s) => s.ref !== null), c.id).toBe(true);
      });

      it('starts every ref with the scheme item code', () => {
        const code = { GBI: /^(EE|EQ|SM|MR|WE|IN)\d+ /, GreenRE: /^RES \d-\d+(\([a-z]\))? / };
        for (const c of set.criteria) {
          for (const s of c.sources) if (s.ref !== null) expect(s.ref, c.id).toMatch(code[s.scheme]);
        }
      });

      it('marks only the criteria the review found no equivalent clause for', () => {
        const none = (scheme: string) =>
          set.criteria.filter((c) => c.sources.some((s) => s.scheme === scheme && s.ref === null)).map((c) => c.id);
        expect(none('GBI')).toEqual(['PA-01', 'EE-02', 'WE-03', 'SM-04']);
        expect(none('GreenRE')).toEqual(['EE-03']);
      });
    });

    it('sets maxPoints to the highest points an answer can earn', () => {
      for (const c of set.criteria) {
        expect(c.maxPoints, c.id).toBeGreaterThan(0);
        expect(c.maxPoints, c.id).toBe(Math.max(...optionPoints(c).map(([, pts]) => pts)));
      }
    });

    it('gives select options unique, stable values and no negative points', () => {
      for (const c of set.criteria) {
        if (c.input.kind !== 'select') continue;
        const values = c.input.options.map((o) => o.value);
        expect(new Set(values).size, c.id).toBe(values.length);
        for (const o of c.input.options) {
          expect(o.value, c.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
          expect(o.points, c.id).toBeGreaterThanOrEqual(0);
        }
      }
    });

    it('matches the criteria, options and points the mockup screens show', () => {
      expect(set.criteria.map((c) => [c.id, c.title, optionPoints(c)])).toEqual(mockup);
    });
  });

  describe('bands', () => {
    it('has Not ready 0–39, Emerging 40–59, Good 60–79 and Strong 80–100 (draft)', () => {
      expect(set.bands).toEqual([
        { id: 'not-ready', label: 'Not ready', minPct: 0 },
        { id: 'emerging', label: 'Emerging', minPct: 40 },
        { id: 'good', label: 'Good', minPct: 60 },
        { id: 'strong', label: 'Strong', minPct: 80 },
      ]);
    });

    it('lists every band once, lowest first, starting at 0 and rising within 0–100', () => {
      expect(set.bands.map((b) => b.id)).toEqual([...bandIds]);
      expect(set.bands[0].minPct).toBe(0);
      for (let i = 1; i < set.bands.length; i++) {
        expect(set.bands[i].minPct).toBeGreaterThan(set.bands[i - 1].minPct);
        expect(set.bands[i].minPct).toBeLessThanOrEqual(100);
      }
    });
  });
});
