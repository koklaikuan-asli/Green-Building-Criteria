import ReviewView from '@/components/ReviewView';
import { DRAFT_PARAM } from '@/lib/routes';

// Review (issue #21). The draft comes from ?draft=<id>.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ReviewPage({ searchParams }: { searchParams: SearchParams }) {
  return <ReviewView draftId={one((await searchParams)[DRAFT_PARAM]) ?? null} />;
}
