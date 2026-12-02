'use client';

import Link from 'next/link';
import { useState } from 'react';
import Stepper, { reviewStep } from '@/components/Stepper';
import Notice from '@/components/Notice';
import SaveStatus, { type SaveState } from '@/components/SaveStatus';
import { currentCriteriaSet } from '@/config/criteria';
import { sampleAnswers } from '@/lib/mockData';
import type { AnswerValue, Criterion, CriterionSource, PillarId } from '@/lib/schema';

/** One answer button. */
interface Choice {
  label: string;
  points: number;
  answer: AnswerValue;
}

/** The answer buttons for a criterion, lowest points first. */
function choicesFor(c: Criterion): Choice[] {
  switch (c.input.kind) {
    case 'boolean':
      return [
        { label: 'No', points: 0, answer: false },
        { label: 'Yes', points: c.maxPoints, answer: true },
      ];
    case 'select':
      return c.input.options.map((o) => ({ label: o.label, points: o.points, answer: o.value }));
    case 'number':
      // Criteria set 2026.1 has no number criteria; the number input comes with the Pillar screens (#20).
      return [];
  }
}

/** Sample answers for each mockup state (issue #3). */
function initialAnswer(c: Criterion, choices: Choice[], state: string): AnswerValue | undefined {
  if (state === 'not-started') return undefined;
  const sample = sampleAnswers[c.id];
  if (state === 'complete') return sample ?? choices.at(-1)?.answer;
  return sample;
}

const sourceText = (sources: CriterionSource[]) => sources.map((s) => `${s.scheme} ${s.ref}`).join(' · ');

export default function PillarForm({ pillarId, state = 'default' }: { pillarId: PillarId; state?: string }) {
  const { pillars } = currentCriteriaSet;
  const idx = pillars.findIndex((p) => p.id === pillarId);
  const pillar = pillars[idx];
  const criteria = currentCriteriaSet.criteria.filter((c) => c.pillar === pillarId);
  // Step 1 is Project details, then one step per pillar, then Review.
  const step = idx + 2;
  const totalSteps = reviewStep;
  const save: SaveState = state === 'saving' ? 'saving' : state === 'save-failed' ? 'failed' : 'saved';

  const [answers, setAnswers] = useState<Record<string, AnswerValue | undefined>>(() =>
    Object.fromEntries(criteria.map((c) => [c.id, initialAnswer(c, choicesFor(c), state)])),
  );

  const rows = criteria.map((c) => {
    const choices = choicesFor(c);
    const selected = choices.find((ch) => ch.answer === answers[c.id]);
    return { c, choices, selected };
  });

  let earned = 0;
  let available = 0;
  let answered = 0;
  for (const { c, selected } of rows) {
    available += c.maxPoints;
    if (selected) {
      answered += 1;
      earned += selected.points;
    }
  }
  const pct = available ? Math.round((earned / available) * 100) : 0;

  const prev = idx === 0
    ? { href: '/assess/project', label: 'Back: Project details' }
    : { href: `/assess/${pillars[idx - 1].id}`, label: `Back: ${pillars[idx - 1].name}` };
  const next = idx === pillars.length - 1
    ? { href: '/assess/review', label: 'Next: Review answers' }
    : { href: `/assess/${pillars[idx + 1].id}`, label: `Next: ${pillars[idx + 1].name}` };

  return (
    <main className="wrap">
      <Stepper current={step} />

      <div className="row between items-end gap-12">
        <div className="stack gap-8">
          <span className="eyebrow">Step {step} of {totalSteps} · Pillar {idx + 1} of {pillars.length}</span>
          <h1 className="title">{pillar.name}</h1>
          <p className="lead">{pillar.intro}</p>
        </div>
        <SaveStatus state={save} />
      </div>

      {save === 'failed' && (
        <Notice
          tone="error"
          title="Your latest answer isn’t saved"
          actions={<>
            <button type="button" className="btn btn-secondary btn-sm">Try again</button>
            <button type="button" className="btn btn-secondary btn-sm">Export JSON</button>
          </>}
        >
          <p>
            Browser storage is full or blocked. Keep this tab open and export a JSON file so you don’t lose your answers,
            then free up space by deleting old drafts on the Assessments page.
          </p>
        </Notice>
      )}

      <div className="split">
        <div className="split-main">
          {rows.map(({ c, choices, selected }) => (
            <section key={c.id} className="card stack gap-12">
              <div className="criterion-header">
                <div className="criterion-text">
                  <span className="criterion-id">{c.id}</span>
                  <h2 className="card-title">{c.title}</h2>
                  <p className="text">{c.description}</p>
                </div>
                {selected
                  ? <span className="pill pill-green">{selected.points} of {c.maxPoints} pts</span>
                  : <span className="pill pill-amber">Not answered</span>}
              </div>
              <div role="group" aria-label={c.title} className="row gap-8">
                {choices.map((ch) => (
                  <button
                    key={String(ch.answer)}
                    type="button"
                    className="option"
                    aria-pressed={selected === ch}
                    onClick={() => setAnswers((a) => ({ ...a, [c.id]: ch.answer }))}
                  >
                    {ch.label} · {ch.points} {ch.points === 1 ? 'pt' : 'pts'}
                  </button>
                ))}
              </div>
              <span className="criterion-source">Source: {sourceText(c.sources)}</span>
            </section>
          ))}

          <div className="page-actions">
            <Link href={prev.href} className="btn btn-secondary">{prev.label}</Link>
            <Link href={next.href} className="btn btn-primary">{next.label}</Link>
          </div>
        </div>

        <aside className="split-side">
          <div className="card stack gap-12">
            <span className="eyebrow">{pillar.shortName} score</span>
            <div className="row items-baseline gap-12">
              <span className="stat stat-lg">{pct}%</span>
              <span className="text">{earned} of {available} points</span>
            </div>
            <div className="bar bar-md"><span style={{ width: `${pct}%` }} /></div>
            <span className="text">{answered} of {criteria.length} criteria answered</span>
          </div>

          <div className="card stack gap-12">
            <h2 className="subheading">All pillars</h2>
            <ul className="list-plain stack gap-8">
              {pillars.map((p, i) => (
                <li key={p.id} className="row between gap-12 fs-md">
                  <span className={i === idx ? 'fw-semibold' : 'fw-normal'}>{p.name}</span>
                  <span className="muted">{i === idx ? `${answered} of ${criteria.length} answered` : i < idx ? 'Done' : 'Not started'}</span>
                </li>
              ))}
            </ul>
          </div>

          {answered < criteria.length && (
            <div className="tint stack gap-8">
              <span className="fs-md fw-semibold">
                {answered === 0 ? 'Nothing answered yet' : `${criteria.length - answered} not answered`}
              </span>
              <p className="text">Unanswered criteria score 0. You can skip them now and come back from the Review step.</p>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
