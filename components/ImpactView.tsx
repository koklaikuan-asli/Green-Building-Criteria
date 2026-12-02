'use client';

import Link from 'next/link';
import { useState } from 'react';
import ResultsHeader from '@/components/ResultsHeader';
import Notice from '@/components/Notice';
import { currentCriteriaSet } from '@/config/criteria';
import { impactFactors, impactHousehold, impactProject } from '@/lib/mockData';
import TableScroll from '@/components/TableScroll';

type Scope = 'household' | 'project';

export default function ImpactView({ state }: { state: string }) {
  const missingProject = state === 'missing-project';
  const [scope, setScope] = useState<Scope>('household');
  const metrics = scope === 'household' ? impactHousehold : impactProject;

  return (
    <main className="wrap page-tight">
      <ResultsHeader active="impact" />

      {missingProject ? (
        <Notice
          tone="error"
          title="Impact can’t be estimated: state and number of units are missing"
          actions={<Link href="/assess/project?state=validation" className="btn btn-secondary btn-sm">Add project details</Link>}
        >
          <p>The state sets the tariff and grid emission factor, and the number of units scales savings to the whole project.</p>
        </Notice>
      ) : (
        <Notice
          tone="warning"
          title="Sample figures: the factors behind this estimate are not sourced yet"
        >
          <p>
            Tariff, grid emission and baseline values are placeholders marked “To source”, so these numbers only show the
            layout. Don’t quote them. <Link href="/methodology#factors">See the factor register</Link>
          </p>
        </Notice>
      )}

      <div className="row between items-center gap-12">
        <h2 className="section-title">Estimated yearly savings</h2>
        {!missingProject && (
          <div role="group" aria-label="Show results for" className="segmented">
            <button type="button" aria-pressed={scope === 'household'} onClick={() => setScope('household')}>Per household</button>
            <button type="button" aria-pressed={scope === 'project'} onClick={() => setScope('project')}>Whole project</button>
          </div>
        )}
      </div>

      {missingProject ? (
        <div className="card empty-state">
          <h3 className="card-title">No estimate yet</h3>
          <p className="text">Add the state and number of units in Project details to see savings per household and for the whole project.</p>
        </div>
      ) : (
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
      )}

      <div className="split">
        <section className="card card-lg split-main">
          <h2 className="card-title">Assumptions behind this estimate</h2>
          <TableScroll label="Assumptions">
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
          </TableScroll>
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

      {!missingProject && (
        <p className="small">Based on answered criteria only: 4 of {currentCriteriaSet.criteria.length} are not answered and add no savings.</p>
      )}

      <p className="small">Indicative estimate only. Real savings depend on occupant behaviour, appliances and tariffs at the time.</p>
    </main>
  );
}
