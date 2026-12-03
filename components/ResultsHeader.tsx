import Link from 'next/link';
import { Button, ButtonLink } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import { sampleProject } from '@/lib/mockData';

const t = messages.resultsHeader;

export default function ResultsHeader({ active }: { active: 'scorecard' | 'impact' }) {
  return (
    <>
      <div className="row between items-end gap-16">
        <div className="stack gap-8">
          <span className="eyebrow">
            {format(t.projectLine, { name: sampleProject.name, agency: sampleProject.agency, units: sampleProject.units, state: sampleProject.state })}
          </span>
          <h1 className="title">{t.title}</h1>
        </div>
        <div className="row gap-8">
          <ButtonLink href="/assess/review" small>{t.editAnswers}</ButtonLink>
          <Button small>{t.exportJson}</Button>
        </div>
      </div>
      <nav aria-label={t.views} className="tabs">
        <Link href="/results" aria-current={active === 'scorecard' ? 'page' : undefined}>{t.scorecard}</Link>
        <Link href="/results/impact" aria-current={active === 'impact' ? 'page' : undefined}>{t.impact}</Link>
      </nav>
    </>
  );
}
