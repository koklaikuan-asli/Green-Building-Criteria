import { notFound } from 'next/navigation';
import PillarForm from '@/components/PillarForm';
import { pillarOrder, type PillarKey } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';

export function generateStaticParams() {
  return pillarOrder.map((pillar) => ({ pillar }));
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
  if (!pillarOrder.includes(pillar as PillarKey)) notFound();
  return <PillarForm key={state} pillarKey={pillar as PillarKey} state={state} />;
}
