import ScorecardView from '@/components/ScorecardView';
import { DRAFT_PARAM } from '@/lib/routes';

// The Scorecard (issue #22). The draft comes from ?draft=<id>.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ResultsPage({ searchParams }: { searchParams: SearchParams }) {
  return <ScorecardView draftId={one((await searchParams)[DRAFT_PARAM]) ?? null} />;
}
