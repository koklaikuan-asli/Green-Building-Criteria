// Sample data for the clickable mockup. Nothing here is real or sourced.
// The criteria are config (config/criteria/, #7); factors and calculations come later (see ARCHITECTURE.md).

import { currentCriteriaSet } from '@/config/criteria';
import type { Answers, BandId, PillarId } from '@/lib/schema';

/**
 * Sample answers shown on the Pillar screens, keyed by criterion ID: an option `value` for
 * select criteria, `true` / `false` for yes/no ones. Unanswered criteria are left out.
 */
export const sampleAnswers: Answers = {
  'PA-01': 'fully',
  'PA-02': 'all-units',
  'PA-03': 'partial',
  'PA-05': 'all-rooms',
  'EE-01': 'units-and-common-areas',
  'EE-02': '3-star',
  'EE-03': true,
  'EE-04': 'pv-ready',
  'WE-01': 'some',
  'WE-03': true,
  'WE-04': 'no',
  'SM-01': '50-to-70',
  'SM-03': true,
  'SM-04': 'some',
  'SM-05': true,
};

export interface CriterionRow {
  id: string;
  title: string;
  pillar: PillarId;
  /** The chosen option's label, "Yes" / "No", or null when not answered. */
  answer: string | null;
  points: number;
  maxPoints: number;
  /** Points the overall score (0–100) would gain if this criterion were maxed. */
  overallGain: number;
}

/**
 * Mockup only: one row per criterion for the "All criteria" view. Ticket #26 replaces this
 * with the scoring engine's results; until then it reads points straight from the config.
 */
export function sampleCriterionRows(answers: Answers = sampleAnswers): CriterionRow[] {
  const { criteria, pillars } = currentCriteriaSet;
  const pillarMax = (id: PillarId) => criteria.filter((c) => c.pillar === id).reduce((n, c) => n + c.maxPoints, 0);

  return criteria.map((c) => {
    const value = answers[c.id];
    let answer: string | null = null;
    let points = 0;
    if (value !== undefined && value !== null) {
      if (c.input.kind === 'boolean') {
        answer = value ? 'Yes' : 'No';
        points = value ? c.maxPoints : 0;
      } else if (c.input.kind === 'select') {
        const option = c.input.options.find((o) => o.value === value);
        answer = option?.label ?? null;
        points = option?.points ?? 0;
      }
    }
    const weight = pillars.find((p) => p.id === c.pillar)?.weight ?? 0;
    const overallGain = ((c.maxPoints - points) / pillarMax(c.pillar)) * weight * 100;
    return { id: c.id, title: c.title, pillar: c.pillar, answer, points, maxPoints: c.maxPoints, overallGain };
  });
}

/** Mockup only: the sample answers with every gap filled with its top option, for "complete" states. */
export function completeSampleAnswers(): Answers {
  const filled: Answers = { ...sampleAnswers };
  for (const c of currentCriteriaSet.criteria) {
    if (filled[c.id] !== undefined) continue;
    if (c.input.kind === 'boolean') filled[c.id] = true;
    else if (c.input.kind === 'select') filled[c.id] = c.input.options[c.input.options.length - 1].value;
  }
  return filled;
}

export const sampleProject = {
  name: 'Sample: Residensi Block A',
  agency: 'PR1MA',
  state: 'Selangor',
  units: 480,
  unitType: 'Apartment / flat, 85 m²',
  stage: 'Design',
};

export const drafts = [
  { name: 'Sample: Residensi Block A', agency: 'PR1MA', units: 480, pct: 50, progress: '2 of 4 pillars', edited: '1 Dec 2026', action: 'Continue', href: '/assess/water' },
  { name: 'Sample: Taman Harmoni Phase 2', agency: 'SPNB', units: 220, pct: 100, progress: 'Complete', edited: '28 Nov 2026', action: 'View results', href: '/results' },
  { name: 'Sample: Pangsapuri Seri Mutiara', agency: 'KPKT GLC', units: 640, pct: 0, progress: 'Not started', edited: '25 Nov 2026', action: 'Continue', href: '/assess/project' },
];

export const pillarResults = [
  { key: 'passive', name: 'Passive architecture', answered: '4 of 5 answered', points: '7 of 10 pts', pct: 70 },
  { key: 'energy', name: 'Energy efficiency', answered: '4 of 5 answered', points: '6 of 10 pts', pct: 60 },
  { key: 'water', name: 'Water efficiency', answered: '3 of 4 answered', points: '3 of 8 pts', pct: 38 },
  { key: 'materials', name: 'Sustainable materials', answered: '4 of 5 answered', points: '6 of 10 pts', pct: 60 },
];

export const gains = [
  { id: 'WE-02', title: 'Rainwater harvesting', pillar: 'Water', now: 'Not answered', gain: '+6.3 pts' },
  { id: 'WE-04', title: 'Efficient irrigation', pillar: 'Water', now: '0 of 2', gain: '+6.3 pts' },
  { id: 'PA-04', title: 'Roof insulation', pillar: 'Passive', now: 'Not answered', gain: '+5.0 pts' },
  { id: 'EE-05', title: 'Envelope heat gain (OTTV)', pillar: 'Energy', now: 'Not answered', gain: '+5.0 pts' },
  { id: 'SM-02', title: 'Recycled or regional materials', pillar: 'Materials', now: 'Not answered', gain: '+5.0 pts' },
  { id: 'EE-02', title: 'Efficient fans and air-conditioning', pillar: 'Energy', now: '1 of 2', gain: '+2.5 pts' },
];

export const impactHousehold = [
  { label: 'Electricity saved', central: '500', unit: 'kWh per year', range: '380 to 620 kWh' },
  { label: 'Bill savings', central: 'RM 115', unit: 'per year', range: 'RM 85 to RM 150' },
  { label: 'Utility cost reduction', central: '12%', unit: 'of a typical yearly bill', range: '9% to 15%' },
  { label: 'Carbon avoided', central: '0.39 t', unit: 'CO₂e per year', range: '0.29 to 0.48 t' },
  { label: 'Water saved', central: '24 m³', unit: 'per year', range: '18 to 30 m³' },
];

export const impactProject = [
  { label: 'Electricity saved', central: '240 MWh', unit: 'per year, 480 units', range: '182 to 298 MWh' },
  { label: 'Bill savings', central: 'RM 55,200', unit: 'per year, all households', range: 'RM 40,800 to RM 72,000' },
  { label: 'Utility cost reduction', central: '12%', unit: 'of a typical yearly bill', range: '9% to 15%' },
  { label: 'Carbon avoided', central: '187 t', unit: 'CO₂e per year', range: '140 to 229 t' },
  { label: 'Water saved', central: '11,520 m³', unit: 'per year', range: '8,640 to 14,400 m³' },
];

export const impactFactors = [
  { name: 'Baseline electricity use', value: '[kWh per year, apartment] – to source', source: '[Survey or utility data]' },
  { name: 'Electricity tariff', value: 'TNB domestic block tariff', source: '[Tariff schedule, effective date TBC]' },
  { name: 'Grid emission factor', value: '[kgCO₂e per kWh, Peninsular] – to source', source: '[Energy Commission (ST)]' },
  { name: 'Water tariff', value: '[RM per m³, Selangor] – to source', source: '[State water operator]' },
  { name: 'Saving per measure', value: 'Factor table v2026.1 (draft)', source: 'GACC factor register' },
];

export const factorRegister = [
  { name: 'Baseline electricity use', value: '[kWh per year, by unit type]', source: '[Survey or utility data]', status: 'To source' },
  { name: 'Electricity tariff', value: 'TNB domestic block tariff', source: '[Tariff schedule]', status: 'To confirm' },
  { name: 'Grid emission factor', value: '[kgCO₂e per kWh, by grid]', source: '[Energy Commission (ST)]', status: 'To source' },
  { name: 'Baseline water use', value: '[m³ per year, by household size]', source: '[Water operator data]', status: 'To source' },
  { name: 'Water tariff', value: '[RM per m³, by state]', source: '[State water operators]', status: 'To source' },
  { name: 'Saving % per measure', value: 'Factor table', source: '[GBI / GreenRE guidance, studies]', status: 'Draft' },
];

export interface PipelineProject {
  name: string;
  agency: 'KPKT GLC' | 'PR1MA' | 'SPNB';
  state: string;
  units: number;
  score: number;
  stage: 'Planning' | 'Design' | 'Tender' | 'Construction';
}

export const pipelineProjects: PipelineProject[] = [
  { name: 'Residensi Mock A', agency: 'PR1MA', state: 'Selangor', units: 480, score: 57, stage: 'Design' },
  { name: 'Taman Mock B Phase 2', agency: 'SPNB', state: 'Perak', units: 220, score: 72, stage: 'Tender' },
  { name: 'Pangsapuri Mock C', agency: 'KPKT GLC', state: 'Johor', units: 640, score: 34, stage: 'Planning' },
  { name: 'Residensi Mock D', agency: 'PR1MA', state: 'Pulau Pinang', units: 350, score: 81, stage: 'Construction' },
  { name: 'Taman Mock E', agency: 'SPNB', state: 'Kedah', units: 160, score: 63, stage: 'Design' },
  { name: 'Pangsapuri Mock F', agency: 'KPKT GLC', state: 'Sabah', units: 520, score: 45, stage: 'Planning' },
  { name: 'Residensi Mock G', agency: 'PR1MA', state: 'W.P. Kuala Lumpur', units: 900, score: 68, stage: 'Tender' },
  { name: 'Taman Mock H', agency: 'SPNB', state: 'Pahang', units: 140, score: 52, stage: 'Design' },
];

/** Pill style for each score band. */
export const bandPillClass: Record<BandId, string> = {
  'not-ready': 'pill pill-red',
  emerging: 'pill pill-amber',
  good: 'pill pill-green',
  strong: 'pill pill-strong',
};

/** The band a 0–100 score falls in, using the current criteria set's thresholds (lowest band first). */
export function bandFor(score: number): { label: string; className: string } {
  const { bands } = currentCriteriaSet;
  const band = bands.findLast((b) => score >= b.minPct) ?? bands[0];
  return { label: band.label, className: bandPillClass[band.id] };
}

export { malaysianStates } from '@/lib/schema/project';
