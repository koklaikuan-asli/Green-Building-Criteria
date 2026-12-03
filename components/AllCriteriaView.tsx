'use client';

import Link from 'next/link';
import Notice from '@/components/Notice';
import { ResultScreen } from '@/components/ScorecardView';
import { Badge, ButtonLink, Card, DataTable } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import { answerText } from '@/lib/results';
import { resultsHref, stepHref } from '@/lib/routes';
import type { AnswerValue, Assessment, AssessmentResult, Criterion } from '@/lib/schema';

// All criteria (issues #5, #22): every criterion with its answer, points and overall gain,
// grouped by pillar, from the assessment result (#13).

const t = messages.allCriteria;

export default function AllCriteriaView({ draftId }: { draftId: string | null }) {
  return (
    <ResultScreen draftId={draftId} title={t.titlePlain}>
      {(session, result) => <AllCriteria assessment={session.state.assessment} result={result} />}
    </ResultScreen>
  );
}

interface Row {
  c: Criterion;
  /** The answer in words, or null when it isn't answered. */
  answer: string | null;
  points: number;
  gain: number;
  gainText: string;
  href: string;
}

function Answer({ text }: { text: string | null }) {
  return text === null ? <Badge tone="amber">{messages.scorecard.notAnswered}</Badge> : <>{text}</>;
}

/** "Answer" or "Change", to the criterion on its pillar screen. */
function Action({ r }: { r: Row }) {
  return (
    <Link href={r.href} className="link-btn">
      {r.answer === null ? t.answer : t.change}<span className="sr-only"> {r.c.id}</span>
    </Link>
  );
}

function AllCriteria({ assessment, result }: { assessment: Assessment; result: AssessmentResult }) {
  const { score, criteriaSet: set } = result;
  const id = assessment.id;
  const total = score.criteria.length;
  const gainOf = new Map(score.gains.map((g) => [g.criterionId, g.overallGain]));
  const answerOf = (criterionId: string): AnswerValue | undefined =>
    Object.hasOwn(assessment.answers, criterionId) ? assessment.answers[criterionId] : undefined;

  const rows: Row[] = set.criteria.map((c) => {
    const s = score.criteria.find((x) => x.criterionId === c.id);
    const answered = s?.answered ?? false;
    const gain = gainOf.get(c.id) ?? 0;
    return {
      c,
      answer: answered ? answerText(c, answerOf(c.id), t) : null,
      points: s?.points ?? 0,
      gain,
      gainText: gain > 0 ? format(messages.scorecard.gain, { n: gain.toFixed(1) }) : t.noGain,
      href: `${stepHref(c.pillar, id)}#${c.id}`,
    };
  });
  const unanswered = score.unanswered.length;
  const version = `${set.version}${set.status === 'draft' ? messages.scorecard.draftSuffix : ''}`;

  return (
    <main className="wrap page-tight">
      <div className="stack gap-8">
        <Link href={resultsHref(id)} className="link-btn link-flush self-start">{t.back}</Link>
        <span className="eyebrow">{format(t.eyebrow, { name: assessment.project.name ?? messages.resultsHeader.untitled, version })}</span>
        <h1 className="title">{format(t.title, { n: total })}</h1>
        <p className="lead">{t.lead}</p>
      </div>

      {unanswered > 0 && (
        <Notice
          tone="warning"
          title={format(t.gapsTitle, { n: unanswered, total })}
          actions={<ButtonLink href={stepHref('review', id)} small>{messages.scorecard.answerMissing}</ButtonLink>}
        >
          <p>{t.gapsBody}</p>
        </Notice>
      )}

      {set.pillars.map((p, i) => {
        const inPillar = rows.filter((r) => r.c.pillar === p.id);
        const ps = score.pillars[i];
        const headingId = `pillar-${p.id}`;
        return (
          <Card as="section" key={p.id} padding="flush" aria-labelledby={headingId}>
            <div className="card-flush-title row between items-baseline gap-8">
              <h2 id={headingId} className="card-title">{p.name}</h2>
              <span className="small">{format(t.pillarLine, { earned: ps.earned, available: ps.available, weight: Math.round(p.weight * 100) })}</span>
            </div>
            <DataTable label={format(t.pillarCriteria, { name: p.name })} minWidth="md" boxClassName="only-wide">
              <thead>
                <tr>
                  <th>{messages.scorecard.colCriterion}</th>
                  <th>{t.colAnswer}</th>
                  <th className="num">{t.colPoints}</th>
                  <th className="num">{t.colGain}</th>
                  <th><span className="sr-only">{t.colAction}</span></th>
                </tr>
              </thead>
              <tbody>
                {inPillar.map((r) => (
                  <tr key={r.c.id}>
                    <td><strong>{r.c.id}</strong> {r.c.title}</td>
                    <td className="muted"><Answer text={r.answer} /></td>
                    <td className="num text-nowrap">{format(t.points, { points: r.points, max: r.c.maxPoints })}</td>
                    <td className={r.gain > 0 ? 'num positive' : 'num muted'}>{r.gainText}</td>
                    <td className="text-right"><Action r={r} /></td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <ul className="list-plain item-list only-narrow" aria-label={format(t.pillarCriteria, { name: p.name })}>
              {inPillar.map((r) => (
                <li key={r.c.id}>
                  <div className="item-head">
                    <span className="item-title"><strong>{r.c.id}</strong> {r.c.title}</span>
                    <Action r={r} />
                  </div>
                  <span className="fs-md"><Answer text={r.answer} /></span>
                  <p className="item-meta">
                    {format(t.pointsNarrow, { points: r.points, max: r.c.maxPoints })}
                    {r.gain > 0 && <> · <span className="positive">{r.gainText}</span> {t.gainNarrow}</>}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        );
      })}

      <p className="small">
        {messages.scorecard.disclaimer}{' '}
        <Link href="/methodology">{t.methodLink}</Link>
      </p>
    </main>
  );
}
