import type { BandId, CriteriaSet, DevelopmentStage, PipelineAgency, PipelineProject } from '@/lib/schema';
import { developmentStages, pipelineAgencies } from '@/lib/schema';
import { bandForScore } from '@/lib/scoring';

// Figures for the Agency pipeline screen (issue #16). Pure (ADR-03): same projects and
// criteria set, same answer.

export type AgencyFilter = PipelineAgency | 'All';

/** The filter chips, in screen order. */
export const agencyFilters: readonly AgencyFilter[] = ['All', ...pipelineAgencies];

/** The projects one agency runs, or every project for "All". Keeps the order given. */
export function filterByAgency(projects: readonly PipelineProject[], filter: AgencyFilter): PipelineProject[] {
  return filter === 'All' ? [...projects] : projects.filter((p) => p.agency === filter);
}

/**
 * A project's band, with the same thresholds and rounding as the scoring engine (#10), so the
 * pipeline and the Scorecard never disagree.
 */
export function bandOf(project: PipelineProject, set: CriteriaSet): BandId {
  return bandForScore(project.overallPct, set.bands);
}

export interface PipelineSummary {
  /** "Projects screened" */
  projects: number;
  /** "Housing units" */
  totalUnits: number;
  /** "Average score", 0–100 and not rounded; null when there are no projects. */
  averagePct: number | null;
  /** "Good or better": projects whose band is Good or higher. */
  goodOrBetter: number;
  /** Lowest score in the Good band, for "Score of 60% or more". */
  goodMinPct: number;
}

/** The summary figures for a list of projects (already filtered by agency). */
export function summarize(projects: readonly PipelineProject[], set: CriteriaSet): PipelineSummary {
  const goodIndex = set.bands.findIndex((b) => b.id === 'good');
  if (goodIndex === -1) throw new Error(`Criteria set ${set.version} has no Good band`);
  const rank = (band: BandId) => set.bands.findIndex((b) => b.id === band);

  return {
    projects: projects.length,
    totalUnits: projects.reduce((n, p) => n + p.units, 0),
    averagePct: projects.length ? projects.reduce((n, p) => n + p.overallPct, 0) / projects.length : null,
    goodOrBetter: projects.filter((p) => rank(bandOf(p, set)) >= goodIndex).length,
    goodMinPct: set.bands[goodIndex].minPct,
  };
}

/** "Projects by stage": a count for every stage, in stage order, including stages with none. */
export function countByStage(projects: readonly PipelineProject[]): { stage: DevelopmentStage; count: number }[] {
  return developmentStages.map((stage) => ({ stage, count: projects.filter((p) => p.stage === stage).length }));
}
