import type { Agency, DevelopmentStage, MalaysianState } from './project';

// A row on the Agency pipeline screen (ARCHITECTURE.md §5.4). Mock data only in the MVP;
// the PipelineRepository (#16) returns these.

export interface PipelineProject {
  id: string;
  name: string;
  agency: Exclude<Agency, 'Other'>;
  state: MalaysianState;
  units: number;
  /** Overall pre-screen score, 0–100. The band comes from the criteria set's thresholds. */
  overallPct: number;
  stage: DevelopmentStage;
}
