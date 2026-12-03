'use client';

import { useEffect, useState } from 'react';
import type { PipelineProject } from '@/lib/schema';
import { MockPipelineRepository, type PipelineRepository } from './repository';

export type PipelineState =
  | { status: 'loading' }
  | { status: 'ready'; projects: PipelineProject[] }
  | { status: 'failed' };

let defaultRepository: PipelineRepository | null = null;

/** The MVP's repository: the mock JSON. Made on first use, so bad data fails in the hook, not on import. */
function mockRepository(): PipelineRepository {
  defaultRepository ??= new MockPipelineRepository();
  return defaultRepository;
}

/**
 * The pipeline's projects for the Agency pipeline screen (issue #16). Reads through a
 * PipelineRepository, so the screen never imports the data itself (ADR-05).
 */
export function usePipeline(repository?: PipelineRepository): PipelineState {
  const [state, setState] = useState<PipelineState>({ status: 'loading' });

  useEffect(() => {
    let current = true;
    Promise.resolve()
      .then(() => (repository ?? mockRepository()).list())
      .then(
        (projects) => current && setState({ status: 'ready', projects }),
        () => current && setState({ status: 'failed' }),
      );
    return () => {
      current = false;
    };
  }, [repository]);

  return state;
}
