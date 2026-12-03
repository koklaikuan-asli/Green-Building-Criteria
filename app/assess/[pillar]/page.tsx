import { notFound } from 'next/navigation';
import PillarForm from '@/components/PillarForm';
import { currentCriteriaSet } from '@/config/criteria';
import { DRAFT_PARAM } from '@/lib/routes';
import type { PillarId } from '@/lib/schema';

// The Pillar screens (issue #20). The draft comes from ?draft=<id>.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const pillars = currentCriteriaSet.pillars;

export function generateStaticParams() {
  return pillars.map((p) => ({ pillar: p.id }));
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
  const found = pillars.find((p) => p.id === pillar);
  if (!found) notFound();
  return <PillarForm pillarId={found.id as PillarId} title={found.name} draftId={one((await searchParams)[DRAFT_PARAM]) ?? null} />;
}
