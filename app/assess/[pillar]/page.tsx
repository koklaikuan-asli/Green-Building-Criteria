import { notFound } from 'next/navigation';
import PillarForm from '@/components/PillarForm';
import { pillarOrder, type PillarKey } from '@/lib/mockData';

export function generateStaticParams() {
  return pillarOrder.map((pillar) => ({ pillar }));
}

export const dynamicParams = false;

export default async function PillarPage({ params }: { params: Promise<{ pillar: string }> }) {
  const { pillar } = await params;
  if (!pillarOrder.includes(pillar as PillarKey)) notFound();
  return <PillarForm pillarKey={pillar as PillarKey} />;
}
