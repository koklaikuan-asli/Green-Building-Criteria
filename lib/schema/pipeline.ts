import { z } from 'zod';
import { developmentStages, malaysianStates, type Agency } from './project';

// A row on the Agency pipeline screen (ARCHITECTURE.md §5.4). Mock data only in the MVP;
// the PipelineRepository (#16) returns these. Validated with Zod because it is read from a
// JSON file now and from an agency feed later.

/** Agencies that run projects; "Other" is only a choice on the Project details form. */
export const pipelineAgencies = ['KPKT GLC', 'PR1MA', 'SPNB'] as const satisfies readonly Exclude<Agency, 'Other'>[];
export type PipelineAgency = (typeof pipelineAgencies)[number];

export const pipelineProjectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  agency: z.enum(pipelineAgencies),
  state: z.enum(malaysianStates),
  units: z.number().int().positive(),
  /** Overall pre-screen score, 0–100. The band comes from the criteria set's thresholds. */
  overallPct: z.number().min(0).max(100),
  stage: z.enum(developmentStages),
});
export type PipelineProject = z.infer<typeof pipelineProjectSchema>;
