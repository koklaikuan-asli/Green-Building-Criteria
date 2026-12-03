import {
  baselineElectricityFor,
  gridEmissionFor,
  measureSavingFor,
  waterTariffFor,
} from '@/config/factors';
import type {
  Factor,
  FactorSet,
  FactorUsed,
  ImpactFigures,
  ImpactResult,
  MalaysianState,
  Range,
  ScoreResult,
  TariffBlock,
  UnitType,
} from '@/lib/schema';
import { RESULT_LABEL, impactInputsSchema, projectDetailsSchema } from '@/lib/schema';

// Impact calculators (issue #11, ARCHITECTURE.md §5.3). Pure TypeScript (ADR-03):
// no React, no I/O, no clock, no randomness. Same input, same output.
//
// All figures are per year. Factor values are used as they are: while a factor set is still a
// placeholder (every value 0, "To source"), every figure is 0 and every factor is flagged.

/** The project details an estimate needs. Check a draft with `impactInputsSchema` first (#13). */
export interface ImpactInput {
  state: MalaysianState;
  /** Number of units in the project. */
  units: number;
  unitType: UnitType;
  /** Average people per household. The factor set's default is used when omitted. */
  householdSize?: number;
}

/**
 * What `estimateImpact` accepts: the required details in range, plus a household size in range
 * if one is given. Run it on a draft's project details first (#13); a failure lists the fields.
 */
export const impactInputSchema = impactInputsSchema.extend({ householdSize: projectDetailsSchema.shape.householdSize });

/** Applies `f` to each end of the range. */
function mapRange(r: Range, f: (x: number) => number): Range {
  return { low: f(r.low), central: f(r.central), high: f(r.high) };
}

/** Combines two ranges end by end. */
function zipRange(a: Range, b: Range, f: (x: number, y: number) => number): Range {
  return { low: f(a.low, b.low), central: f(a.central, b.central), high: f(a.high, b.high) };
}

/**
 * Cost of `quantity` (kWh or m³) in one month under a block tariff. Each block's rate applies
 * only to the part of the quantity that falls inside that block.
 *
 * Throws on a malformed tariff: no blocks, bounds that are not positive and increasing, a last
 * block that isn't open-ended, or a negative rate. Throws on a negative or non-finite quantity.
 */
export function blockTariffCost(blocks: readonly TariffBlock[], quantity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) throw new RangeError(`Quantity must be 0 or more, got ${quantity}`);
  if (blocks.length === 0) throw new RangeError('A block tariff needs at least one block');

  let cost = 0;
  let lower = 0;
  for (const [i, block] of blocks.entries()) {
    const last = i === blocks.length - 1;
    if (!Number.isFinite(block.rate) || block.rate < 0) throw new RangeError(`Tariff block ${i + 1} has an invalid rate`);
    if (last !== (block.upTo === null)) throw new RangeError('Only the last tariff block is open-ended (upTo: null)');
    if (block.upTo !== null && !(block.upTo > lower)) {
      throw new RangeError(`Tariff block ${i + 1} must end above where it starts (${lower})`);
    }
    const upper = block.upTo ?? Infinity;
    if (quantity > lower) cost += (Math.min(quantity, upper) - lower) * block.rate;
    lower = upper;
  }
  return cost;
}

/**
 * Yearly cost of `quantityPerYear` under a tariff priced in monthly blocks, assuming use is
 * spread evenly over twelve months.
 */
export function yearlyTariffCost(blocks: readonly TariffBlock[], quantityPerYear: number): number {
  return 12 * blockTariffCost(blocks, quantityPerYear / 12);
}

/**
 * Bill saved per year by cutting use from `baselinePerYear` by `savedPerYear`:
 * tariff(baseline) − tariff(baseline − saved), so the saving is priced in the blocks it comes off.
 */
export function yearlyBillSaving(blocks: readonly TariffBlock[], baselinePerYear: number, savedPerYear: number): number {
  return yearlyTariffCost(blocks, baselinePerYear) - yearlyTariffCost(blocks, Math.max(baselinePerYear - savedPerYear, 0));
}

/**
 * Combined saving share (0–1) from the scored measures, for electricity or water.
 *
 * Each answered criterion's points are looked up in the factor set's saving table. Measures
 * stack on what is left after the others (1 − Π(1 − sᵢ)), so they never add up past 100%.
 * Answers that earn no points, or that the table has no entry for, save nothing.
 */
export function combinedSaving(scores: ScoreResult, factors: FactorSet, utility: 'electricity' | 'water'): Range {
  let remaining: Range = { low: 1, central: 1, high: 1 };
  for (const c of scores.criteria) {
    if (!c.answered || c.points <= 0) continue;
    const saving = measureSavingFor(factors, c.criterionId, c.points);
    if (!saving) continue;
    const share = mapRange(saving[utility], (s) => Math.min(Math.max(s, 0), 1));
    remaining = zipRange(remaining, share, (r, s) => r * (1 - s));
  }
  return mapRange(remaining, (r) => 1 - r);
}

/** A factor value as plain text: up to six significant figures, no trailing zeros. */
export function factorNumber(n: number): string {
  return String(Number(n.toPrecision(6)));
}

function formatPct(share: number): string {
  return `${factorNumber(Math.round(share * 1000) / 10)}%`;
}

/** e.g. "15% (12–20%)" */
function rangeText(share: Range): string {
  return `${formatPct(share.central)} (${formatPct(share.low)}–${formatPct(share.high)})`;
}

/** A block tariff as text, e.g. "0.218 up to 200; 0.334 above 200 (RM per kWh)". */
export function tariffText(blocks: readonly TariffBlock[], unit: string): string {
  const parts = blocks.map((b, i) => {
    const rate = factorNumber(b.rate);
    if (b.upTo !== null) return `${rate} up to ${factorNumber(b.upTo)}`;
    return i === 0 ? `${rate} flat` : `${rate} above ${factorNumber(blocks[i - 1].upTo ?? 0)}`;
  });
  return `${parts.join('; ')} (${unit})`;
}

function used(f: Factor<unknown>, valueText: string): FactorUsed {
  return {
    factorId: f.id,
    name: f.name,
    valueText: f.status === 'to-source' ? 'Not sourced yet' : valueText,
    source: f.source,
    effectiveDate: f.effectiveDate,
    status: f.status,
    unconfirmed: f.status !== 'confirmed',
  };
}

/**
 * Estimates yearly electricity, water, bill and carbon savings for one household and for the
 * whole project, as low / central / high ranges (ARCHITECTURE.md §5.3, ADR-04).
 *
 * `scores` is the scoring engine's result for the same assessment (`scoreAssessment`).
 * Throws a RangeError when `input` is out of range: run `impactInputsSchema` on a draft first.
 */
export function estimateImpact(input: ImpactInput, scores: ScoreResult, factors: FactorSet): ImpactResult {
  const checked = impactInputSchema.safeParse(input);
  if (!checked.success) {
    throw new RangeError(`Impact input is not valid: ${checked.error.issues.map((i) => i.message).join('; ')}`);
  }
  const { state, units, unitType, householdSize } = checked.data;

  // Electricity
  const baselineKwhFactor = baselineElectricityFor(factors, unitType);
  const tariff = factors.electricityTariff;
  const emission = gridEmissionFor(factors, state);
  const baselineKwh = baselineKwhFactor.value;
  const electricityShare = combinedSaving(scores, factors, 'electricity');
  const electricityKwh = mapRange(electricityShare, (s) => baselineKwh * s);
  const electricityBillRm = mapRange(electricityKwh, (kwh) => yearlyBillSaving(tariff.value, baselineKwh, kwh));
  const carbonT = mapRange(electricityKwh, (kwh) => (kwh * emission.value) / 1000);

  // Water
  const perPerson = factors.baselineWaterM3PerPerson;
  const sizeFactor = householdSize === undefined ? factors.defaultHouseholdSize : undefined;
  const people = householdSize ?? factors.defaultHouseholdSize.value;
  const waterTariff = waterTariffFor(factors, state);
  const baselineM3 = perPerson.value * people;
  const waterShare = combinedSaving(scores, factors, 'water');
  const waterM3 = mapRange(waterShare, (s) => baselineM3 * s);
  const waterBillRm = mapRange(waterM3, (m3) => yearlyBillSaving(waterTariff.value, baselineM3, m3));

  // Utility cost reduction: both bill savings over both baseline bills.
  const baselineBill = yearlyTariffCost(tariff.value, baselineKwh) + yearlyTariffCost(waterTariff.value, baselineM3);
  const utilityCostReductionPct = zipRange(electricityBillRm, waterBillRm, (e, w) =>
    baselineBill > 0 ? ((e + w) / baselineBill) * 100 : 0,
  );

  const perHousehold: ImpactFigures = { electricityKwh, electricityBillRm, waterM3, waterBillRm, carbonT, utilityCostReductionPct };
  const times = (r: Range) => mapRange(r, (x) => x * units);
  const wholeProject: ImpactFigures = {
    electricityKwh: times(electricityKwh),
    electricityBillRm: times(electricityBillRm),
    waterM3: times(waterM3),
    waterBillRm: times(waterBillRm),
    carbonT: times(carbonT),
    utilityCostReductionPct: { ...utilityCostReductionPct },
  };

  const factorsUsed: FactorUsed[] = [
    used(baselineKwhFactor, `${factorNumber(baselineKwh)} ${baselineKwhFactor.unit}`),
    used(tariff, tariffText(tariff.value, tariff.unit)),
    used(emission, `${factorNumber(emission.value)} ${emission.unit}`),
    used(perPerson, `${factorNumber(perPerson.value)} ${perPerson.unit}`),
    ...(sizeFactor ? [used(sizeFactor, `${factorNumber(sizeFactor.value)} ${sizeFactor.unit}`)] : []),
    used(waterTariff, tariffText(waterTariff.value, waterTariff.unit)),
    used(
      factors.measureSavings,
      `Electricity ${rangeText(electricityShare)}, water ${rangeText(waterShare)} of household baseline`,
    ),
  ];

  return {
    label: RESULT_LABEL,
    factorSetVersion: factors.version,
    perHousehold,
    wholeProject,
    units,
    factorsUsed,
    hasUnconfirmedFactors: factorsUsed.some((f) => f.unconfirmed),
  };
}
