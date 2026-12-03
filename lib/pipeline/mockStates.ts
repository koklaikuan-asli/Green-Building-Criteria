import type { PipelineAgency } from '@/lib/schema';
import { MockPipelineRepository, type PipelineRepository } from './repository';

// The Agency pipeline's mockup states (lib/mockStates.ts, issue #3) as repositories (#25), so
// the screen shows each state from what the repository gives it, with the real filter and
// figures, rather than faking rows. Kept out of ./index so other screens don't bundle the
// mock JSON.

/** The agency the "No projects" state leaves out, and opens filtered to. */
export const NO_PROJECTS_AGENCY: PipelineAgency = 'SPNB';

/** The mock pipeline without NO_PROJECTS_AGENCY's projects. Made once, so `usePipeline` sees the same repository each render. */
const noProjectsRepository: PipelineRepository = {
  async list() {
    return (await new MockPipelineRepository().list()).filter((p) => p.agency !== NO_PROJECTS_AGENCY);
  },
};

/** The repository for a pipeline state, or undefined for the default mock data. */
export function pipelineRepositoryFor(state: string): PipelineRepository | undefined {
  return state === 'no-projects' ? noProjectsRepository : undefined;
}
