'use client';

import { useEffect, useMemo, useState } from 'react';
import DraftScreen, { SaveFailedNotice, type ReadySession } from '@/components/DraftScreen';
import SaveStatus from '@/components/SaveStatus';
import Stepper, { reviewStepOf } from '@/components/Stepper';
import { Badge, ButtonLink, Callout, Card, FormField, ProgressBar, fieldProps } from '@/components/ui';
import { choicesFor, numberAnswerFromInput, progressOf, stepsOf } from '@/lib/assessment';
import { format, messages } from '@/lib/i18n';
import { stepHref } from '@/lib/routes';
import type { AnswerValue, Criterion, CriterionSource, PillarId } from '@/lib/schema';
import { scoreAssessment } from '@/lib/scoring';

// The Pillar screens (issue #20): one pillar's criteria from the draft's criteria set (#7),
// answers saved to the draft as they are given (#9), and the pillar score from the scoring
// engine (#10). States are in docs/states.md, "Pillar screens".

const t = messages.pillarForm;

const pointsText = (n: number) => format(n === 1 ? t.pointsOne : t.pointsMany, { n });
const sourceText = (sources: CriterionSource[]) => sources.map((s) => `${s.scheme} ${s.ref}`).join(' · ');

/** `draftId` comes from ?draft=; `title` is the pillar's name, shown until the draft opens. */
export default function PillarForm({ pillarId, title, draftId }: { pillarId: PillarId; title: string; draftId: string | null }) {
  return (
    <DraftScreen draftId={draftId} title={title}>
      {(session) => <Pillar key={session.state.assessment.id} session={session} pillarId={pillarId} />}
    </DraftScreen>
  );
}

function Pillar({ session, pillarId }: { session: ReadySession; pillarId: PillarId }) {
  const { state, setAnswer, clearAnswer } = session;
  const { assessment, criteriaSet: set } = state;
  const { pillars } = set;
  const idx = pillars.findIndex((p) => p.id === pillarId);
  const pillar = pillars[idx];
  const criteria = set.criteria.filter((c) => c.pillar === pillarId);

  const score = useMemo(() => scoreAssessment(assessment, set), [assessment, set]);
  const progress = useMemo(() => progressOf(assessment, set), [assessment, set]);
  const steps = useMemo(() => stepsOf(assessment, set, progress), [assessment, set, progress]);

  const pillarScore = score.pillars[idx];
  const scored = new Map(score.criteria.map((c) => [c.criterionId, c]));
  const pct = Math.round(pillarScore.pct);
  const left = pillarScore.criteriaCount - pillarScore.answeredCount;

  // Step 1 is Project details, then one step per pillar, then Review.
  const step = idx + 2;
  const prev = idx === 0
    ? { href: stepHref('project', assessment.id), label: t.backProject }
    : { href: stepHref(pillars[idx - 1].id, assessment.id), label: format(t.back, { name: pillars[idx - 1].name }) };
  const next = idx === pillars.length - 1
    ? { href: stepHref('review', assessment.id), label: t.nextReview }
    : { href: stepHref(pillars[idx + 1].id, assessment.id), label: format(t.next, { name: pillars[idx + 1].name }) };

  // "Answer now" on Review links to a criterion (#21). The cards only exist once the draft has
  // loaded, after the browser looked for the #fragment, so go to it here.
  useEffect(() => {
    const target = decodeURIComponent(window.location.hash.slice(1));
    const card = target ? document.getElementById(target) : null;
    if (!card) return;
    card.scrollIntoView({ block: 'start' });
    card.focus({ preventScroll: true });
  }, []);

  const answerOf = (id: string): AnswerValue | undefined => (Object.hasOwn(assessment.answers, id) ? assessment.answers[id] : undefined);

  return (
    <main className="wrap">
      <Stepper assessment={assessment} current={step} linkDraft />

      <div className="row between items-end gap-12">
        <div className="stack gap-8">
          <span className="eyebrow">
            {format(t.eyebrow, { step, total: reviewStepOf(assessment), n: idx + 1, count: pillars.length })}
          </span>
          <h1 className="title">{pillar.name}</h1>
          <p className="lead">{pillar.intro}</p>
        </div>
        <SaveStatus state={state.save} />
      </div>

      <SaveFailedNotice session={session} title={t.saveFailedTitle} />

      <div className="split">
        <div className="split-main">
          {criteria.map((c) => {
            const result = scored.get(c.id);
            return (
              <Card as="section" key={c.id} id={c.id} tabIndex={-1} className="stack gap-12 content-target">
                <div className="criterion-header">
                  <div className="criterion-text">
                    <span className="criterion-id">{c.id}</span>
                    <h2 className="card-title" id={`${c.id}-title`}>{c.title}</h2>
                    <p className="text">{c.description}</p>
                  </div>
                  {result?.answered
                    ? <Badge tone="green">{format(t.earned, { points: result.points, max: c.maxPoints })}</Badge>
                    : <Badge tone="amber">{t.notAnswered}</Badge>}
                </div>
                {c.input.kind === 'number'
                  ? <NumberAnswer criterion={c} value={answerOf(c.id)} onAnswer={(v) => setAnswer(c.id, v)} onClear={() => clearAnswer(c.id)} />
                  : <Choices criterion={c} value={answerOf(c.id)} answered={!!result?.answered} onAnswer={(v) => setAnswer(c.id, v)} />}
                <span className="criterion-source">{format(t.source, { refs: sourceText(c.sources) })}</span>
              </Card>
            );
          })}

          <div className="page-actions">
            <ButtonLink href={prev.href}>{prev.label}</ButtonLink>
            <ButtonLink href={next.href} variant="primary">{next.label}</ButtonLink>
          </div>
        </div>

        <aside className="split-side">
          <Card className="stack gap-12">
            <span className="eyebrow">{format(t.score, { name: pillar.shortName })}</span>
            <div className="row items-baseline gap-12">
              <span className="stat stat-lg">{pct}%</span>
              <span className="text">{format(t.scorePoints, { earned: pillarScore.earned, available: pillarScore.available })}</span>
            </div>
            <ProgressBar percent={pct} size="md" label={format(t.score, { name: pillar.shortName })} />
            <span className="text">{format(t.answered, { answered: pillarScore.answeredCount, total: pillarScore.criteriaCount })}</span>
          </Card>

          <Card className="stack gap-12">
            <h2 className="subheading">{t.allPillars}</h2>
            <ul className="list-plain stack gap-8">
              {pillars.map((p, i) => {
                const s = steps.find((st) => st.id === p.id);
                const pp = progress.pillars[i];
                const status = s?.status === 'done' ? t.pillarDone
                  : s?.status === 'in-progress' ? format(t.pillarAnswered, { answered: pp.answered, total: pp.total })
                  : t.pillarNotStarted;
                return (
                  <li key={p.id} className="row between gap-12 fs-md">
                    <span className={i === idx ? 'fw-semibold' : 'fw-normal'}>{p.name}</span>
                    <span className="muted">{status}</span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {left > 0 && (
            <Callout className="stack gap-8">
              <span className="fs-md fw-semibold">
                {pillarScore.answeredCount === 0 ? t.nothingAnswered : format(t.notAnsweredCount, { n: left })}
              </span>
              <p className="text">{t.skipHint}</p>
            </Callout>
          )}
        </aside>
      </div>
    </main>
  );
}

/** Toggle buttons for a yes/no or select criterion; the chosen one has aria-pressed. */
function Choices({ criterion: c, value, answered, onAnswer }: {
  criterion: Criterion;
  value: AnswerValue | undefined;
  /** Whether `value` fits the criterion; an answer that doesn't (e.g. from an older set) presses nothing. */
  answered: boolean;
  onAnswer: (v: AnswerValue) => void;
}) {
  return (
    <div role="group" aria-labelledby={`${c.id}-title`} className="row gap-8">
      {choicesFor(c, t).map((ch) => (
        <button
          key={String(ch.answer)}
          type="button"
          className="option"
          aria-pressed={answered && ch.answer === value}
          onClick={() => onAnswer(ch.answer)}
        >
          {format(t.choice, { label: ch.label, points: pointsText(ch.points) })}
        </button>
      ))}
    </div>
  );
}

/** A number input for a number criterion. Blank clears the answer; a negative number isn't saved. */
function NumberAnswer({ criterion: c, value, onAnswer, onClear }: {
  criterion: Criterion;
  value: AnswerValue | undefined;
  onAnswer: (v: number) => void;
  onClear: () => void;
}) {
  const [text, setText] = useState(typeof value === 'number' ? String(value) : '');
  const [invalid, setInvalid] = useState(false);
  const id = `${c.id}-answer`;
  const unit = c.input.kind === 'number' ? c.input.unit : '';
  const error = invalid ? t.numberError : null;

  const onChange = (next: string) => {
    setText(next);
    const parsed = numberAnswerFromInput(next);
    setInvalid(parsed.kind === 'invalid');
    if (parsed.kind === 'answer') onAnswer(parsed.value);
    else if (parsed.kind === 'clear') onClear();
  };

  return (
    <FormField id={id} label={format(t.numberLabel, { unit })} error={error}>
      <input type="number" inputMode="decimal" min={0} step="any" value={text}
        onChange={(e) => onChange(e.target.value)} {...fieldProps(id, error)} />
    </FormField>
  );
}
