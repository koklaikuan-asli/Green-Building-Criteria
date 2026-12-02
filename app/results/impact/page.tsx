'use client';

import Link from 'next/link';
import { useState } from 'react';
import ResultsHeader from '@/components/ResultsHeader';
import { WarnIcon } from '@/components/Icons';
import { impactFactors, impactHousehold, impactProject } from '@/lib/mockData';

type Scope = 'household' | 'project';

export default function ImpactPage() {
  const [scope, setScope] = useState<Scope>('household');
  const metrics = scope === 'household' ? impactHousehold : impactProject;

  return (
    <main className="wrap" style={{ gap: 24 }}>
      <ResultsHeader active="impact" />

      <div className="notice">
        <WarnIcon />
        <p>
          <strong>Sample figures.</strong> Tariff, grid emission and baseline factors are not sourced yet, so these numbers
          only show the layout. <Link href="/methodology#factors">See the factor register</Link>
        </p>
      </div>

      <div className="row between items-center gap-12">
        <h2 className="section-title">Estimated yearly savings</h2>
        <div role="group" aria-label="Show results for" className="segmented">
          <button type="button" aria-pressed={scope === 'household'} onClick={() => setScope('household')}>Per household</button>
          <button type="button" aria-pressed={scope === 'project'} onClick={() => setScope('project')}>Whole project</button>
        </div>
      </div>

      <div className="grid-auto">
        {metrics.map((m) => (
          <section key={m.label} className="card stack gap-8" style={{ padding: 22 }}>
            <span className="eyebrow">{m.label}</span>
            <span className="big" style={{ fontSize: 34, lineHeight: 1.05 }}>{m.central}</span>
            <span className="text">{m.unit}</span>
            <div className="range" aria-hidden="true" />
            <span className="small">Range {m.range}</span>
          </section>
        ))}
      </div>

      <div className="split">
        <section className="card card-lg split-main" style={{ gap: 14 }}>
          <h2 className="card-title">Assumptions behind this estimate</h2>
          <div className="table-box">
            <table className="data" style={{ minWidth: 560, fontSize: 14 }}>
              <thead>
                <tr><th style={{ paddingLeft: 0 }}>Factor</th><th>Value used</th><th>Source</th></tr>
              </thead>
              <tbody>
                {impactFactors.map((f) => (
                  <tr key={f.name}>
                    <td style={{ paddingLeft: 0, fontWeight: 600 }}>{f.name}</td>
                    <td className="muted">{f.value}</td>
                    <td className="muted">{f.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href="/methodology" className="link-btn" style={{ alignSelf: 'flex-start', paddingLeft: 0 }}>How these estimates are calculated</Link>
        </section>

        <aside className="split-side tint" style={{ padding: 24 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>What drives these savings</h2>
          <p className="text" style={{ color: 'var(--green-dark)' }}>
            Mostly the Passive architecture and Energy efficiency answers. Raising the Water score adds water savings but no
            carbon savings.
          </p>
          <Link href="/results" className="link-btn" style={{ paddingLeft: 0, color: 'var(--green-dark)' }}>See where to gain points</Link>
        </aside>
      </div>

      <p className="small" style={{ margin: 0 }}>Indicative estimate only. Real savings depend on occupant behaviour, appliances and tariffs at the time.</p>
    </main>
  );
}
