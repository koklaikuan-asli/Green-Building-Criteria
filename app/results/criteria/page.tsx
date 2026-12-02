import type { Metadata } from 'next';
import Link from 'next/link';
import { currentCriteriaSet } from '@/config/criteria';
import Notice from '@/components/Notice';
import TableScroll from '@/components/TableScroll';
import { completeSampleAnswers, sampleCriterionRows, sampleProject, type CriterionRow } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';

export const metadata: Metadata = {
  title: 'All criteria · GreenAfford Criteria Checker (mockup)',
};

const { pillars, criteria, version } = currentCriteriaSet;

function gainText(r: CriterionRow) {
  return r.overallGain > 0 ? `+${r.overallGain.toFixed(1)} pts` : '–';
}

function Answer({ r }: { r: CriterionRow }) {
  return r.answer === null ? <span className="pill pill-amber">Not answered</span> : <>{r.answer}</>;
}

/** Every criterion with its answer and points, grouped by pillar (issue #5). */
export default async function AllCriteriaPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('criteria', (await searchParams).state);
  const complete = state === 'complete';
  const rows = sampleCriterionRows(complete ? completeSampleAnswers() : undefined);
  const unanswered = rows.filter((r) => r.answer === null).length;
  const scorecardHref = complete ? '/results?state=complete' : '/results';

  return (
    <main className="wrap page-tight">
      <div className="stack gap-8">
        <Link href={scorecardHref} className="link-btn link-flush self-start">← Scorecard</Link>
        <span className="eyebrow">
          {sampleProject.name} · Criteria set {version} (draft)
        </span>
        <h1 className="title">All {criteria.length} criteria</h1>
        <p className="lead">
          Each criterion’s answer and points, by pillar. “Overall gain” is how much the overall score would rise if that
          criterion got full points.
        </p>
      </div>

      {unanswered > 0 && (
        <Notice
          tone="warning"
          title={`${unanswered} of ${criteria.length} criteria not answered`}
          actions={<Link href="/assess/review" className="btn btn-secondary btn-sm">Answer the missing criteria</Link>}
        >
          <p>They score 0 until they’re answered, so the overall score may be too low.</p>
        </Notice>
      )}

      {pillars.map((p) => {
        const inPillar = rows.filter((r) => r.pillar === p.id);
        const earned = inPillar.reduce((n, r) => n + r.points, 0);
        const available = inPillar.reduce((n, r) => n + r.maxPoints, 0);
        const headingId = `pillar-${p.id}`;
        return (
          <section key={p.id} className="card card-flush" aria-labelledby={headingId}>
            <div className="card-flush-title row between items-baseline gap-8">
              <h2 id={headingId} className="card-title">{p.name}</h2>
              <span className="small">{earned} of {available} pts · weight {Math.round(p.weight * 100)}%</span>
            </div>
            <TableScroll label={`${p.name} criteria`} className="only-wide">
              <table className="data data-md">
                <thead>
                  <tr>
                    <th>Criterion</th>
                    <th>Answer</th>
                    <th className="num">Points</th>
                    <th className="num">Overall gain</th>
                    <th><span className="sr-only">Action</span></th>
                  </tr>
                </thead>
                <tbody>
                  {inPillar.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{r.id}</strong> {r.title}</td>
                      <td className="muted"><Answer r={r} /></td>
                      <td className="num text-nowrap">{r.points} of {r.maxPoints}</td>
                      <td className={r.overallGain > 0 ? 'num positive' : 'num muted'}>{gainText(r)}</td>
                      <td className="text-right">
                        <Link href={`/assess/${p.id}`} className="link-btn">
                          {r.answer === null ? 'Answer' : 'Change'}<span className="sr-only"> {r.id}</span>
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScroll>
            <ul className="list-plain item-list only-narrow" aria-label={`${p.name} criteria`}>
              {inPillar.map((r) => (
                <li key={r.id}>
                  <div className="item-head">
                    <span className="item-title"><strong>{r.id}</strong> {r.title}</span>
                    <Link href={`/assess/${p.id}`} className="link-btn">
                      {r.answer === null ? 'Answer' : 'Change'}<span className="sr-only"> {r.id}</span>
                    </Link>
                  </div>
                  <span className="fs-md"><Answer r={r} /></span>
                  <p className="item-meta">
                    {r.points} of {r.maxPoints} pts{r.overallGain > 0 && <> · <span className="positive">{gainText(r)}</span> overall if maxed</>}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      <p className="small">
        Indicative pre-screening only, not a GBI Malaysia or GreenRE rating.{' '}
        <Link href="/methodology">How scores are worked out</Link>
      </p>
    </main>
  );
}
