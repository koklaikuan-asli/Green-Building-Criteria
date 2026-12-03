import type { FactorStatus, ImpactResult, Range } from '@/lib/schema';

// What the Impact screen shows (issue #23), from the impact estimate (#11) in the assessment
// result (#13). Pure: no React, no I/O. The screen is components/ImpactView.tsx.

/** Per household, or every unit in the project. */
export type ImpactScope = 'household' | 'project';

export type ImpactFigureId = 'electricity' | 'bill' | 'cost' | 'carbon' | 'water';

/** The unit a figure is shown in. */
export type ImpactUnit = 'kWh' | 'MWh' | 'RM' | 'pct' | 't' | 'm3';

export interface ImpactFigure {
  id: ImpactFigureId;
  unit: ImpactUnit;
  /** Low, central and high, already in `unit`. */
  range: Range;
}

/** Electricity is shown in MWh once the high end reaches this many kWh. */
export const MWH_FROM_KWH = 10_000;

function mapRange(r: Range, f: (x: number) => number): Range {
  return { low: f(r.low), central: f(r.central), high: f(r.high) };
}

function addRanges(a: Range, b: Range): Range {
  return { low: a.low + b.low, central: a.central + b.central, high: a.high + b.high };
}

/**
 * The five figures for a scope, in the order the screen shows them: electricity saved, bill
 * savings (electricity and water together), utility cost reduction, carbon avoided and water
 * saved. Values are the estimate's own (#11); only the electricity unit changes, to MWh for
 * large figures.
 */
export function impactFigures(impact: ImpactResult, scope: ImpactScope): ImpactFigure[] {
  const f = scope === 'household' ? impact.perHousehold : impact.wholeProject;
  const mwh = f.electricityKwh.high >= MWH_FROM_KWH;
  return [
    {
      id: 'electricity',
      unit: mwh ? 'MWh' : 'kWh',
      range: mwh ? mapRange(f.electricityKwh, (kwh) => kwh / 1000) : f.electricityKwh,
    },
    { id: 'bill', unit: 'RM', range: addRanges(f.electricityBillRm, f.waterBillRm) },
    { id: 'cost', unit: 'pct', range: f.utilityCostReductionPct },
    { id: 'carbon', unit: 't', range: f.carbonT },
    { id: 'water', unit: 'm3', range: f.waterM3 },
  ];
}

/**
 * A figure as text, e.g. "500 kWh", "RM 55,200", "12%", "0.39 t". Estimates are ranges, not
 * exact figures (ADR-04), so amounts keep three significant figures and percentages none after
 * the point.
 */
export function formatImpact(value: number, unit: ImpactUnit, locale: string): string {
  const n =
    unit === 'pct'
      ? new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value)
      : new Intl.NumberFormat(locale, { maximumSignificantDigits: 3 }).format(value);
  switch (unit) {
    case 'RM': return `RM ${n}`;
    case 'pct': return `${n}%`;
    case 'm3': return `${n} m³`;
    default: return `${n} ${unit}`;
  }
}

/**
 * Where the range bar puts the low end and the central marker, as a percentage of its width.
 * The bar runs from 0 to a little past the high end, so the high end sits at 80%. Null when
 * the high end is 0: there is no range to draw.
 */
export function rangeBar(range: Range): { low: number; central: number } | null {
  if (!(range.high > 0)) return null;
  const at = (x: number) => Math.min(Math.max((x / range.high) * 80, 0), 80);
  return { low: at(range.low), central: at(range.central) };
}

/**
 * Which warning the screen shows about the factors (#23): "unsourced" while any factor used is
 * still a placeholder, "unconfirmed" while any is To confirm or Draft, and null once every
 * factor used is Confirmed.
 */
export function factorWarning(impact: ImpactResult): 'unsourced' | 'unconfirmed' | null {
  if (!impact.hasUnconfirmedFactors) return null;
  return impact.factorsUsed.some((f) => f.status === 'to-source') ? 'unsourced' : 'unconfirmed';
}

/** How many of the factors used are not Confirmed yet. */
export function unconfirmedCount(impact: ImpactResult): number {
  return impact.factorsUsed.filter((f) => f.unconfirmed).length;
}

/** Pill colour for a factor's status. Each passes WCAG AA (scripts/check-contrast.mjs). */
export const factorStatusTone: Record<FactorStatus, 'green' | 'amber' | 'red'> = {
  'to-source': 'red',
  'to-confirm': 'amber',
  draft: 'amber',
  confirmed: 'green',
};
