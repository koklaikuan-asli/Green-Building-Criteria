import { notFound } from 'next/navigation';
import PillarForm from '@/components/PillarForm';
import { currentCriteriaSet } from '@/config/criteria';
import type { PillarId } from '@/lib/schema';
import { pickState, type SearchParams } from '@/lib/mockStates';

const pillarIds: string[] = currentCriteriaSet.pillars.map((p) => p.id);

export function generateStaticParams() {
  return pillarIds.map((pillar) => ({ pillar }));
}

export const dynamicParams = false;

export default async function PillarPage({
  params,
  searchParams,
}: {
  params: Promise<{ pillar: string }>;
  searchParams: SearchParams;
}) {
  const { pillar } = await params;
  const state = pickState('pillar', (await searchParams).state);
  if (!pillarIds.includes(pillar)) notFound();
  return <PillarForm key={state} pillarId={pillar as PillarId} state={state} />;
}
