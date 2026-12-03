import ProjectForm from '@/components/ProjectForm';
import { DRAFT_PARAM } from '@/lib/routes';

// Project details (issue #19). The draft comes from ?draft=<id>; ?new=1 marks a draft Home
// has just started, so Cancel can offer to discard it.

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProjectDetailsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  return <ProjectForm draftId={one(params[DRAFT_PARAM]) ?? null} isNew={one(params.new) === '1'} />;
}
