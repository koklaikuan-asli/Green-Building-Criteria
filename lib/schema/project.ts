import { z } from 'zod';

// Project details: entered on the Project details screen, shown on Home, Review and Results.

export const agencies = ['KPKT GLC', 'PR1MA', 'SPNB', 'Other'] as const;
export type Agency = (typeof agencies)[number];

export const malaysianStates = [
  'Johor', 'Kedah', 'Kelantan', 'Melaka', 'Negeri Sembilan', 'Pahang', 'Perak', 'Perlis', 'Pulau Pinang',
  'Sabah', 'Sarawak', 'Selangor', 'Terengganu', 'W.P. Kuala Lumpur', 'W.P. Labuan', 'W.P. Putrajaya',
] as const;
export type MalaysianState = (typeof malaysianStates)[number];

export const unitTypes = ['apartment', 'terrace', 'townhouse'] as const;
export type UnitType = (typeof unitTypes)[number];
export const unitTypeLabels: Record<UnitType, string> = {
  apartment: 'Apartment / flat',
  terrace: 'Terrace house',
  townhouse: 'Townhouse',
};

export const developmentStages = ['planning', 'design', 'tender', 'construction'] as const;
export type DevelopmentStage = (typeof developmentStages)[number];
export const developmentStageLabels: Record<DevelopmentStage, string> = {
  planning: 'Planning',
  design: 'Design',
  tender: 'Tender',
  construction: 'Construction',
};

/**
 * Draft limits that catch typos, not policy (docs/states.md). Confirm them against
 * the criteria and factor configs (#7, #8).
 */
export const projectLimits = {
  units: { min: 1, max: 20_000 },
  floorAreaM2: { min: 20, max: 300 },
  householdSize: { min: 1, max: 15 },
} as const;

// Messages say what to do, in the wording of docs/states.md.
export const projectMessages = {
  name: 'Enter a project name',
  agency: 'Choose the agency running the project',
  state: 'Choose the state the project is in',
  units: 'Enter a whole number of units from 1 to 20,000',
  unitType: 'Choose the main unit type',
  floorAreaM2: 'Enter a floor area from 20 to 300 m²',
  householdSize: 'Enter a household size from 1 to 15',
  stage: 'Choose a development stage',
} as const;

const m = projectMessages;
const lim = projectLimits;

/** Complete, valid project details. Used to validate the Project details form before moving on. */
export const projectDetailsSchema = z.object({
  name: z.string({ error: m.name }).trim().min(1, m.name).max(200, 'Use a project name of 200 characters or fewer'),
  agency: z.enum(agencies, { error: m.agency }),
  state: z.enum(malaysianStates, { error: m.state }),
  units: z.number({ error: m.units }).int(m.units).min(lim.units.min, m.units).max(lim.units.max, m.units),
  unitType: z.enum(unitTypes, { error: m.unitType }),
  floorAreaM2: z.number({ error: m.floorAreaM2 }).min(lim.floorAreaM2.min, m.floorAreaM2).max(lim.floorAreaM2.max, m.floorAreaM2),
  householdSize: z
    .number({ error: m.householdSize })
    .min(lim.householdSize.min, m.householdSize)
    .max(lim.householdSize.max, m.householdSize)
    .optional(),
  stage: z.enum(developmentStages, { error: m.stage }).optional(),
});
export type ProjectDetails = z.infer<typeof projectDetailsSchema>;

/**
 * Project details as saved in a draft while the user is still typing: every field
 * optional, and numbers not yet range-checked. Values must still have the right type.
 */
export const projectDetailsDraftSchema = z.object({
  name: z.string().max(200).optional(),
  agency: z.enum(agencies).optional(),
  state: z.enum(malaysianStates).optional(),
  units: z.number().finite().optional(),
  unitType: z.enum(unitTypes).optional(),
  floorAreaM2: z.number().finite().optional(),
  householdSize: z.number().finite().optional(),
  stage: z.enum(developmentStages).optional(),
});
export type ProjectDetailsDraft = z.infer<typeof projectDetailsDraftSchema>;

/** The project details needed to estimate impact (Review and Impact "project details missing" states). */
export const impactRequiredFields = ['state', 'units', 'unitType'] as const satisfies readonly (keyof ProjectDetails)[];

/**
 * Checks a draft's project details are present and in range before impact is estimated
 * (#11, #13). Drafts and imported files may hold half-typed values such as 0 units.
 */
export const impactInputsSchema = projectDetailsSchema.pick({ state: true, units: true, unitType: true });
export type ImpactInputs = z.infer<typeof impactInputsSchema>;
