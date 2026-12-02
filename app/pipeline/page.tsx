import PipelineView from '@/components/PipelineView';
import { pickState, type SearchParams } from '@/lib/mockStates';

export default async function PipelinePage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('pipeline', (await searchParams).state);
  return <PipelineView key={state} state={state} />;
}
