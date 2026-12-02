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
    <main className="wrap page-tight">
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
          <section key={m.label} className="card card-compact stack gap-8">
            <span className="eyebrow">{m.label}</span>
            <span className="stat stat-sm">{m.central}</span>
            <span className="text">{m.unit}</span>
            <div className="range" aria-hidden="true" />
            <span className="small">Range {m.range}</span>
          </section>
        ))}
      </div>

      <div className="split">
        <section className="card card-lg split-main">
          <h2 className="card-title">Assumptions behind this estimate</h2>
          <div className="table-box">
            <table className="data data-sm data-compact data-flush">
              <thead>
                <tr><th>Factor</th><th>Value used</th><th>Source</th></tr>
              </thead>
              <tbody>
                {impactFactors.map((f) => (
                  <tr key={f.name}>
                    <td className="fw-semibold">{f.name}</td>
                    <td className="muted">{f.value}</td>
                    <td className="muted">{f.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Link href="/methodology" className="link-btn link-flush self-start">How these estimates are calculated</Link>
        </section>

        <aside className="split-side tint">
          <h2 className="subheading">What drives these savings</h2>
          <p className="text">
            Mostly the Passive architecture and Energy efficiency answers. Raising the Water score adds water savings but no
            carbon savings.
          </p>
          <Link href="/results" className="link-btn link-flush">See where to gain points</Link>
        </aside>
      </div>

      <p className="small">Indicative estimate only. Real savings depend on occupant behaviour, appliances and tariffs at the time.</p>
    </main>
  );
}
