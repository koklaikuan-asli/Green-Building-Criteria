// Sample data for the clickable mockup. Nothing here is real or sourced.
// The criteria are config (config/criteria/, #7); factors and calculations come later (see ARCHITECTURE.md).

import { currentCriteriaSet } from '@/config/criteria';
import type { Answers, BandId } from '@/lib/schema';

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

export const factorRegister = [
  { name: 'Baseline electricity use', value: '[kWh per year, by unit type]', source: '[Survey or utility data]', status: 'To source' },
  { name: 'Electricity tariff', value: 'TNB domestic block tariff', source: '[Tariff schedule]', status: 'To confirm' },
  { name: 'Grid emission factor', value: '[kgCO₂e per kWh, by grid]', source: '[Energy Commission (ST)]', status: 'To source' },
  { name: 'Baseline water use', value: '[m³ per year, by household size]', source: '[Water operator data]', status: 'To source' },
  { name: 'Water tariff', value: '[RM per m³, by state]', source: '[State water operators]', status: 'To source' },
  { name: 'Saving % per measure', value: 'Factor table', source: '[GBI / GreenRE guidance, studies]', status: 'Draft' },
];

// The Agency pipeline's sample projects are in data/mock/pipeline.json, read through the
// PipelineRepository in lib/pipeline/ (#16).

/** Pill style for each score band. */
export const bandPillClass: Record<BandId, string> = {
  'not-ready': 'pill pill-red',
  emerging: 'pill pill-amber',
  good: 'pill pill-green',
  strong: 'pill pill-strong',
};

export { malaysianStates } from '@/lib/schema/project';
