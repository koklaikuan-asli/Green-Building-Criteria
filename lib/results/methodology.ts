import { allFactors } from '@/config/factors';
import { factorNumber, tariffText } from '@/lib/impact';
import type { BandId, CriteriaSet, Factor, FactorSet, FactorSource, FactorStatus, PillarId } from '@/lib/schema';

// What the Methodology page shows (issue #24): pillar weights, band ranges, the factor register
// and which pillars save energy or water, all read from a criteria set (#7) and a factor set
// (#8) so the page can't drift from the engines. Pure; the page is app/methodology/page.tsx.

/** A pillar's weight as a whole-number percentage. */
export function pillarWeights(set: Pick<CriteriaSet, 'pillars'>): { id: PillarId; name: string; pct: number }[] {
  return set.pillars.map((p) => ({ id: p.id, name: p.name, pct: Math.round(p.weight * 100) }));
}

/**
 * Each band's overall-score range, lowest band first. A band runs from its `minPct` to one below
 * the next band's (whole-number scores, as the Scorecard rounds them); the top band to 100.
 */
export function bandRanges(set: Pick<CriteriaSet, 'bands'>): { id: BandId; label: string; from: number; to: number }[] {
  return set.bands.map((b, i) => ({ id: b.id, label: b.label, from: b.minPct, to: i + 1 < set.bands.length ? set.bands[i + 1].minPct - 1 : 100 }));
}

/**
 * The pillars whose answers save electricity or water: those with a criterion in the factor
 * set's saving table, in the criteria set's pillar order.
 */
export function savingPillars(criteria: Pick<CriteriaSet, 'pillars' | 'criteria'>, factors: Pick<FactorSet, 'measureSavings'>): string[] {
  const saving = new Set(factors.measureSavings.value.map((m) => m.criterionId));
  const pillars = new Set(criteria.criteria.filter((c) => saving.has(c.id)).map((c) => c.pillar));
  return criteria.pillars.filter((p) => pillars.has(p.id)).map((p) => p.name);
}

/** A factor set is a draft while any of its factors is not "Confirmed". */
export function isDraftFactorSet(set: FactorSet): boolean {
  return allFactors(set).some((f) => f.status !== 'confirmed');
}

/**
 * A factor's value as the register shows it: nothing while it is "To source" (its value is only
 * a marker), the number or tariff as text, or the size of the saving table.
 */
export type FactorValue =
  | { kind: 'unsourced' }
  | { kind: 'text'; text: string }
  | { kind: 'savings'; entries: number; criteria: number };

export interface FactorRow {
  id: string;
  name: string;
  value: FactorValue;
  source: FactorSource | null;
  effectiveDate: string | null;
  status: FactorStatus;
}

const isObjectArray = (v: unknown): v is Record<string, unknown>[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'object' && x !== null);

function valueOf(f: Factor<unknown>): FactorValue {
  if (f.status === 'to-source') return { kind: 'unsourced' };
  const v = f.value;
  if (typeof v === 'number') return { kind: 'text', text: `${factorNumber(v)} ${f.unit}` };
  if (isObjectArray(v) && v.every((x) => 'criterionId' in x)) {
    return { kind: 'savings', entries: v.length, criteria: new Set(v.map((x) => x.criterionId)).size };
  }
  if (isObjectArray(v) && v.every((x) => 'upTo' in x && 'rate' in x)) {
    return { kind: 'text', text: tariffText(v as { upTo: number | null; rate: number }[], f.unit) };
  }
  return { kind: 'text', text: f.unit };
}

/** Every factor in the set, in `allFactors` order, as the Methodology factor register lists it. */
export function factorRegister(set: FactorSet): FactorRow[] {
  return allFactors(set).map((f) => ({
    id: f.id,
    name: f.name,
    value: valueOf(f),
    source: f.source,
    effectiveDate: f.effectiveDate,
    status: f.status,
  }));
}
