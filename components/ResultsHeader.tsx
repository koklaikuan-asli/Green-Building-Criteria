'use client';

import Link from 'next/link';
import { Button, ButtonLink } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import { impactHref, resultsHref, stepHref } from '@/lib/routes';
import type { Assessment } from '@/lib/schema';
import { downloadExport } from '@/lib/transfer/download';

// The Results header (issues #17, #22): the project, Edit answers, Export JSON and the
// Scorecard / Impact tabs. With `linkDraft`, links carry the draft on and Export records the
// factor set the results used. The Impact screen is still the mockup (#23) and leaves it off.

const t = messages.resultsHeader;

/** "Residensi Block A · PR1MA · 480 units · Selangor", leaving out anything not given yet. */
function projectLine(a: Assessment) {
  const p = a.project;
  return [p.name ?? t.untitled, p.agency, p.units === undefined ? undefined : format(t.unitsCount, { n: p.units }), p.state]
    .filter((part) => part !== undefined)
    .join(' · ');
}

export default function ResultsHeader({
  active,
  assessment,
  factorSetVersion,
  linkDraft = false,
}: {
  active: 'scorecard' | 'impact';
  assessment: Assessment;
  /** The factor set the results on screen were worked out with, recorded in the export. */
  factorSetVersion?: string;
  linkDraft?: boolean;
}) {
  const id = assessment.id;
  const href = {
    review: linkDraft ? stepHref('review', id) : '/assess/review',
    scorecard: linkDraft ? resultsHref(id) : '/results',
    impact: linkDraft ? impactHref(id) : '/results/impact',
  };

  return (
    <>
      <div className="row between items-end gap-16">
        <div className="stack gap-8">
          <span className="eyebrow">{projectLine(assessment)}</span>
          <h1 className="title">{t.title}</h1>
        </div>
        <div className="row gap-8">
          <ButtonLink href={href.review} small>{t.editAnswers}</ButtonLink>
          <Button small onClick={() => downloadExport(assessment, { factorSetVersion })}>{t.exportJson}</Button>
        </div>
      </div>
      <nav aria-label={t.views} className="tabs">
        <Link href={href.scorecard} aria-current={active === 'scorecard' ? 'page' : undefined}>{t.scorecard}</Link>
        <Link href={href.impact} aria-current={active === 'impact' ? 'page' : undefined}>{t.impact}</Link>
      </nav>
    </>
  );
}
