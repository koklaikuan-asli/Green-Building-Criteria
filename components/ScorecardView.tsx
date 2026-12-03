'use client';

import { useMemo, type ReactNode } from 'react';
import DraftScreen, { type ReadySession } from '@/components/DraftScreen';
import Notice from '@/components/Notice';
import ResultsHeader from '@/components/ResultsHeader';
import { Badge, ButtonLink, Card, DataTable, ProgressBar, type BadgeTone } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import { buildResult, bandWidths, unansweredGain } from '@/lib/results';
import { criteriaHref, impactHref, stepHref } from '@/lib/routes';
import type { AssessmentResult, BandId } from '@/lib/schema';

// The Scorecard (issue #22): the overall score, band, pillar scores and where to gain points,
// all from the assessment result (#13). States are in docs/states.md, "Scorecard".

const t = messages.scorecard;

/** Rows shown in "Where to gain points"; "Show all criteria" lists the rest. */
const GAINS_SHOWN = 5;

/** Band pill colours. Each pill's text and background pass WCAG AA (scripts/check-contrast.mjs). */
export const bandTone: Record<BandId, BadgeTone> = {
  'not-ready': 'red',
  emerging: 'amber',
  good: 'green',
  strong: 'strong',
};

/** Points to one decimal place, as the gains are shown ("+6.3 pts"). */
const oneDecimal = (n: number) => n.toFixed(1);

/** Shared by the Scorecard and All criteria: opens the draft and works out its result. */
export function ResultScreen({
  draftId,
  title,
  children,
}: {
  draftId: string | null;
  title: string;
  children: (session: ReadySession, result: AssessmentResult) => ReactNode;
}) {
  return (
    <DraftScreen draftId={draftId} title={title}>
      {(session) => <WithResult session={session} title={title}>{children}</WithResult>}
    </DraftScreen>
  );
}

function WithResult({ session, title, children }: {
  session: ReadySession;
  title: string;
  children: (session: ReadySession, result: AssessmentResult) => ReactNode;
}) {
  const { assessment } = session.state;
  const outcome = useMemo(() => buildResult(assessment), [assessment]);
  if (!outcome.ok) {
    return (
      <main className="wrap page-tight">
        <h1 className="title">{title}</h1>
        <Notice tone="error" title={t.unknownSetTitle} actions={<ButtonLink href="/" small>{messages.draftScreen.toAssessments}</ButtonLink>}>
          <p>{format(t.unknownSetBody, { version: outcome.version })}</p>
        </Notice>
      </main>
    );
  }
  return <>{children(session, outcome.result)}</>;
}

export default function ScorecardView({ draftId }: { draftId: string | null }) {
  return (
    <ResultScreen draftId={draftId} title={messages.resultsHeader.title}>
      {(session, result) => <Scorecard session={session} result={result} />}
    </ResultScreen>
  );
}

function Scorecard({ session, result }: { session: ReadySession; result: AssessmentResult }) {
  const { assessment } = session.state;
  const { score, criteriaSet: set } = result;
  const id = assessment.id;
  const total = score.criteria.length;
  const unanswered = score.unanswered.length;
  const overall = Math.round(score.overallPct);
  const band = set.bands.find((b) => b.id === score.band);
  const draft = (status: 'draft' | 'final') => (status === 'draft' ? t.draftSuffix : '');
  const pillarOf = (pillarId: string) => set.pillars.find((p) => p.id === pillarId);
  const criterionOf = (criterionId: string) => set.criteria.find((c) => c.id === criterionId);
  const scoreOf = (criterionId: string) => score.criteria.find((c) => c.criterionId === criterionId);

  const gains = score.gains.slice(0, GAINS_SHOWN).map((g) => {
    const c = criterionOf(g.criterionId);
    const s = scoreOf(g.criterionId);
    return {
      id: g.criterionId,
      title: c?.title ?? g.criterionId,
      pillar: (c && pillarOf(c.pillar)?.name) ?? '',
      now: s?.answered ? format(t.nowPoints, { points: s.points, max: s.maxPoints }) : t.notAnswered,
      gain: format(t.gain, { n: oneDecimal(g.overallGain) }),
    };
  });

  const widths = bandWidths(set);
  /** The band scale follows the set's thresholds. */
  const columns = { gridTemplateColumns: widths.map((b) => `${b.width}fr`).join(' ') };
  const weights = set.pillars.map((p) => format(t.weightPart, { name: p.shortName, pct: Math.round(p.weight * 100) })).join(', ');

  return (
    <main className="wrap page-tight">
      <ResultsHeader active="scorecard" assessment={assessment} factorSetVersion={result.factorSetVersion} linkDraft />

      {unanswered > 0 && (
        <Notice
          tone="warning"
          title={format(t.gapsTitle, { n: unanswered, total })}
          actions={<ButtonLink href={stepHref('review', id)} small>{t.answerMissing}</ButtonLink>}
        >
          <p>{format(t.gapsBody, { gain: Math.round(unansweredGain(score)) })}</p>
        </Notice>
      )}

      <div className="split items-stretch">
        <Card as="section" padding="lg" className="split-side split-side-wide" aria-labelledby="overall-title">
          <span className="eyebrow" id="overall-title">{t.overall}</span>
          <div className="row items-baseline gap-12">
            <span className="stat stat-xl">{overall}%</span>
            <Badge tone={bandTone[score.band]} large>{band?.label ?? score.band}</Badge>
          </div>
          <div className="stack gap-8" role="img" aria-label={`${t.bandScale}: ${overall}%, ${band?.label ?? score.band}`}>
            <div className="band-scale" style={columns}>
              {widths.map((b) => <div key={b.id} />)}
              <span className="band-marker" style={{ left: `${overall}%` }} />
            </div>
            <div className="band-labels" style={columns} aria-hidden="true">{widths.map((b) => <span key={b.id}>{b.label}</span>)}</div>
          </div>
          <p className="text">
            {format(t.weighted, { n: set.pillars.length, weights })}{' '}
            {unanswered === 0 ? format(t.allAnswered, { total }) : format(t.someUnanswered, { n: unanswered, total })}
          </p>
          <p className="small divider-top">{t.disclaimer}</p>
          <p className="small">
            {format(t.versions, {
              criteria: `${result.criteriaSetVersion}${draft(set.status)}`,
              factors: result.factorSetVersion,
            })}
          </p>
        </Card>

        <Card as="section" padding="lg" className="split-main">
          <h2 className="card-title">{t.byPillar}</h2>
          {score.pillars.map((p) => {
            const pillar = pillarOf(p.pillar);
            const pct = Math.round(p.pct);
            return (
              <div key={p.pillar} className="stack gap-8">
                <div className="row between gap-12 fs-base">
                  <span className="fw-semibold">{pillar?.name}</span>
                  <span className="muted">
                    {format(t.pillarPoints, { earned: p.earned, available: p.available })} · <strong className="ink">{pct}%</strong>
                  </span>
                </div>
                <ProgressBar percent={pct} size="lg" label={pillar?.name ?? p.pillar} />
              </div>
            );
          })}
        </Card>
      </div>

      <Card as="section" padding="lg" className="stack gap-16">
        <div className="row between items-baseline gap-8">
          <h2 className="card-title">{t.gainsTitle}</h2>
          <span className="small">{t.gainsSort}</span>
        </div>
        {gains.length === 0 ? (
          <p className="text">{t.gainsNone}</p>
        ) : (
          <>
            <DataTable label={t.gainsTitle} minWidth="md" flush boxClassName="only-wide">
              <thead>
                <tr>
                  <th>{t.colCriterion}</th>
                  <th>{t.colPillar}</th>
                  <th>{t.colNow}</th>
                  <th className="num">{t.colGain}</th>
                </tr>
              </thead>
              <tbody>
                {gains.map((g) => (
                  <tr key={g.id}>
                    <td><strong>{g.id}</strong> {g.title}</td>
                    <td className="muted">{g.pillar}</td>
                    <td className="muted">{g.now}</td>
                    <td className="num positive">{g.gain}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
            <ul className="list-plain item-list only-narrow" aria-label={t.gainsTitle}>
              {gains.map((g) => (
                <li key={g.id}>
                  <div className="item-head">
                    <span className="item-title"><strong>{g.id}</strong> {g.title}</span>
                    <span className="positive">{g.gain}</span>
                  </div>
                  <p className="item-meta">{g.pillar} · {format(t.now, { now: g.now })}</p>
                </li>
              ))}
            </ul>
          </>
        )}
        <ButtonLink href={criteriaHref(id)} small className="self-start">{format(t.showAll, { n: total })}</ButtonLink>
      </Card>

      <ButtonLink href={impactHref(id)} variant="primary" className="self-end">{t.nextImpact}</ButtonLink>
    </main>
  );
}
