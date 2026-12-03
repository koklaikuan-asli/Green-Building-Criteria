import type { Metadata } from 'next';
import AllCriteriaView from '@/components/AllCriteriaView';
import { DRAFT_PARAM } from '@/lib/routes';

// All criteria (issues #5, #22). The draft comes from ?draft=<id>.

export const metadata: Metadata = {
  title: 'All criteria · GreenAfford Criteria Checker (mockup)',
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function AllCriteriaPage({ searchParams }: { searchParams: SearchParams }) {
  return <AllCriteriaView draftId={one((await searchParams)[DRAFT_PARAM]) ?? null} />;
}
