import ImpactView from '@/components/ImpactView';
import { pickState, type SearchParams } from '@/lib/mockStates';

export default async function ImpactPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('impact', (await searchParams).state);
  return <ImpactView key={state} state={state} />;
}
