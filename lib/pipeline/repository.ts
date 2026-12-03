import { z } from 'zod';
import pipelineJson from '@/data/mock/pipeline.json';
import { pipelineProjectSchema, type PipelineProject } from '@/lib/schema';

// Where the Agency pipeline's projects come from (issue #16, ARCHITECTURE.md §5.4, ADR-05).
// Screens and hooks talk to this interface only, so an agency data feed can replace the mock
// JSON later without UI changes. Async so a remote source fits too.

export interface PipelineRepository {
  /** Every project in the pipeline. Rejects if the source can't be read or isn't valid. */
  list(): Promise<PipelineProject[]>;
}

const projectsSchema = z.array(pipelineProjectSchema).superRefine((projects, ctx) => {
  const seen = new Set<string>();
  for (const [i, p] of projects.entries()) {
    if (seen.has(p.id)) ctx.addIssue({ code: 'custom', path: [i, 'id'], message: `Duplicate project ID "${p.id}"` });
    seen.add(p.id);
  }
});

/**
 * The MVP's source: `data/mock/pipeline.json`, validated with Zod. The screen shows a
 * "Mock data" banner while this is in use (goal G4). Pass other data to test with.
 */
export class MockPipelineRepository implements PipelineRepository {
  private readonly projects: PipelineProject[];

  /** Throws a ZodError if the data isn't a list of valid projects with unique IDs. */
  constructor(data: unknown = pipelineJson) {
    this.projects = projectsSchema.parse(data);
  }

  async list(): Promise<PipelineProject[]> {
    return this.projects.map((p) => ({ ...p }));
  }
}
