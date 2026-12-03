import ImpactView from '@/components/ImpactView';
import { DRAFT_PARAM } from '@/lib/routes';

// The Impact estimate (issue #23). The draft comes from ?draft=<id>.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ImpactPage({ searchParams }: { searchParams: SearchParams }) {
  return <ImpactView draftId={one((await searchParams)[DRAFT_PARAM]) ?? null} />;
}
