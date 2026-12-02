'use client';

import Link from 'next/link';
import { useState } from 'react';
import Stepper from '@/components/Stepper';
import { CheckIcon } from '@/components/Icons';
import { pillarOrder, pillars, type PillarKey } from '@/lib/mockData';

export default function PillarForm({ pillarKey }: { pillarKey: PillarKey }) {
  const pillar = pillars[pillarKey];
  const idx = pillarOrder.indexOf(pillarKey);

  const [answers, setAnswers] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(pillar.criteria.map((c) => [c.id, c.sample])),
  );

  let earned = 0;
  let available = 0;
  let answered = 0;
  for (const c of pillar.criteria) {
    const max = Math.max(...c.options.map((o) => o[1]));
    available += max;
    const sel = answers[c.id];
    if (sel !== null && sel !== undefined) {
      answered += 1;
      earned += c.options[sel][1];
    }
  }
  const pct = available ? Math.round((earned / available) * 100) : 0;

  const prev = idx === 0
    ? { href: '/assess/project', label: 'Back: Project details' }
    : { href: `/assess/${pillarOrder[idx - 1]}`, label: `Back: ${pillars[pillarOrder[idx - 1]].name}` };
  const next = idx === pillarOrder.length - 1
    ? { href: '/assess/review', label: 'Next: Review answers' }
    : { href: `/assess/${pillarOrder[idx + 1]}`, label: `Next: ${pillars[pillarOrder[idx + 1]].name}` };

  return (
    <main className="wrap">
      <Stepper current={pillar.step} />

      <div className="stack gap-8">
        <span className="eyebrow">Step {pillar.step} of 6 · Pillar {idx + 1} of 4</span>
        <h1 className="title">{pillar.name}</h1>
        <p className="lead">{pillar.intro}</p>
      </div>

      <div className="split">
        <div className="split-main">
          {pillar.criteria.map((c) => {
            const sel = answers[c.id];
            const has = sel !== null && sel !== undefined;
            const max = Math.max(...c.options.map((o) => o[1]));
            return (
              <section key={c.id} className="card stack gap-12">
                <div className="criterion-header">
                  <div className="criterion-text">
                    <span className="criterion-id">{c.id}</span>
                    <h2 className="card-title">{c.title}</h2>
                    <p className="text">{c.description}</p>
                  </div>
                  {has
                    ? <span className="pill pill-green">{c.options[sel][1]} of {max} pts</span>
                    : <span className="pill pill-amber">Not answered</span>}
                </div>
                <div role="group" aria-label={c.title} className="row gap-8">
                  {c.options.map(([label, pts], i) => (
                    <button
                      key={label}
                      type="button"
                      className="option"
                      aria-pressed={has && sel === i}
                      onClick={() => setAnswers((a) => ({ ...a, [c.id]: i }))}
                    >
                      {label} · {pts} {pts === 1 ? 'pt' : 'pts'}
                    </button>
                  ))}
                </div>
                <span className="criterion-source">Source: GBI [ref] · GreenRE [ref]</span>
              </section>
            );
          })}

          <div className="page-actions">
            <Link href={prev.href} className="btn btn-secondary">{prev.label}</Link>
            <Link href={next.href} className="btn btn-primary">{next.label}</Link>
          </div>
        </div>

        <aside className="split-side">
          <div className="card stack gap-12">
            <span className="eyebrow">{pillar.short} score</span>
            <div className="row items-baseline gap-12">
              <span className="stat stat-lg">{pct}%</span>
              <span className="text">{earned} of {available} points</span>
            </div>
            <div className="bar bar-md"><span style={{ width: `${pct}%` }} /></div>
            <span className="text">{answered} of {pillar.criteria.length} criteria answered</span>
          </div>

          <div className="card stack gap-12">
            <h2 className="subheading">All pillars</h2>
            <ul className="list-plain stack gap-8">
              {pillarOrder.map((k, i) => (
                <li key={k} className="row between gap-12 fs-md">
                  <span className={i === idx ? 'fw-semibold' : 'fw-normal'}>{pillars[k].name}</span>
                  <span className="muted">{i < idx ? 'Done' : i === idx ? `${pct}% so far` : 'Not started'}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="tint stack gap-8">
            <span className="row items-center gap-8 fs-md fw-semibold"><CheckIcon />Saved in this browser</span>
            <p className="text">Unanswered criteria score 0. You can come back to them from the Review step.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
