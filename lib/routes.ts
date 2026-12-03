import type { DraftDestination } from '@/lib/assessment/home';
import type { StepId } from '@/lib/assessment/steps';

// Links to a draft's screens (issue #18). The draft is named by the `draft` search
// parameter, e.g. /assess/energy?draft=<id>; the screens read it as they are wired to real
// drafts (#19–#22).

export const DRAFT_PARAM = 'draft';

const withDraft = (path: string, draftId: string) => `${path}?${DRAFT_PARAM}=${encodeURIComponent(draftId)}`;

export function stepHref(step: StepId, draftId: string): string {
  return withDraft(`/assess/${step}`, draftId);
}

export function resultsHref(draftId: string): string {
  return withDraft('/results', draftId);
}

export function destinationHref(d: DraftDestination, draftId: string): string {
  return d.kind === 'results' ? resultsHref(draftId) : stepHref(d.step, draftId);
}

/** Home after an import, so it can say which draft was added. */
export function importedHref(draftId: string): string {
  return `/?imported=${encodeURIComponent(draftId)}`;
}
