'use client';

import { useRef, useState } from 'react';
import { InfoIcon } from '@/components/Icons';
import { currentCriteriaSet } from '@/config/criteria';
import { bandFor, pipelineProjects } from '@/lib/mockData';
import TableScroll from '@/components/TableScroll';

/** Lowest score in the Good band. */
const goodMin = (() => {
  const good = currentCriteriaSet.bands.find((b) => b.id === 'good');
  if (!good) throw new Error('The criteria set has no Good band');
  return good.minPct;
})();

const agencies = ['All', 'KPKT GLC', 'PR1MA', 'SPNB'] as const;
type AgencyFilter = (typeof agencies)[number];
const stageNames = ['Planning', 'Design', 'Tender', 'Construction'] as const;

export default function PipelineView({ state }: { state: string }) {
  // "no-projects" shows the empty result for one agency (mockup state, issue #3).
  const noProjects = state === 'no-projects';
  const [agency, setAgency] = useState<AgencyFilter>(noProjects ? 'SPNB' : 'All');
  const allChip = useRef<HTMLButtonElement>(null);

  // The empty-state button disappears once projects show, so keep keyboard focus on the filter.
  const showAll = () => {
    setAgency('All');
    allChip.current?.focus();
  };
  const rows = noProjects && agency === 'SPNB' ? [] : pipelineProjects.filter((p) => agency === 'All' || p.agency === agency);

  const units = rows.reduce((s, r) => s + r.units, 0);
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
  const good = rows.filter((r) => r.score >= goodMin).length;
  const counts = stageNames.map((n) => rows.filter((r) => r.stage === n).length);
  const maxCount = Math.max(1, ...counts);

  const kpis = [
    { label: 'Projects screened', value: String(rows.length), note: 'Mock data' },
    { label: 'Housing units', value: units.toLocaleString('en-MY'), note: 'Across screened projects' },
    { label: 'Average score', value: rows.length ? `${avg}%` : '–', note: 'Indicative pre-screen' },
    { label: 'Good or better', value: `${good} of ${rows.length}`, note: `Score of ${goodMin}% or more` },
  ];

  const emptyState = (
    <div className="empty-state">
      <h3 className="card-title">No {agency === 'All' ? '' : `${agency} `}projects screened yet</h3>
      <p className="text">Projects appear here once the agency has run a pre-screen. Choose another agency, or show all agencies.</p>
      <button type="button" className="btn btn-secondary btn-sm" onClick={showAll}>Show all agencies</button>
    </div>
  );

  return (
    <main className="wrap page-tight">
      <div className="notice items-center">
        <InfoIcon />
        <p><strong>Mock data.</strong> This view shows example projects only. It is not connected to any agency system yet.</p>
      </div>

      <div className="row between items-end gap-16">
        <div className="stack gap-8">
          <h1 className="title">Agency pipeline</h1>
          <p className="lead">Green pre-screening across the RMK-13 affordable housing pipeline.</p>
        </div>
        <div role="group" aria-label="Filter by agency" className="row gap-8">
          {agencies.map((a) => (
            <button
              key={a}
              ref={a === 'All' ? allChip : undefined}
              type="button"
              className="chip"
              aria-pressed={agency === a}
              onClick={() => setAgency(a)}
            >
              {a === 'All' ? 'All agencies' : a}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-auto">
        {kpis.map((k) => (
          <div key={k.label} className="card card-compact stack gap-8">
            <span className="eyebrow">{k.label}</span>
            <span className="stat stat-sm">{k.value}</span>
            <span className="small">{k.note}</span>
          </div>
        ))}
      </div>

      <div className="split">
        <section className="card card-flush split-main">
          <h2 className="card-title card-flush-title">Projects</h2>
          <TableScroll label="Projects" className="only-wide">
            <table className="data data-lg">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Agency</th>
                  <th>State</th>
                  <th className="num">Units</th>
                  <th>Pre-screen</th>
                  <th>Stage</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      {emptyState}
                    </td>
                  </tr>
                )}
                {rows.map((r) => {
                  const band = bandFor(r.score);
                  return (
                    <tr key={r.name}>
                      <td className="fw-semibold">{r.name}</td>
                      <td className="muted">{r.agency}</td>
                      <td className="muted">{r.state}</td>
                      <td className="num muted">{r.units.toLocaleString('en-MY')}</td>
                      <td><span className="score-cell"><strong>{r.score}%</strong><span className={band.className}>{band.label}</span></span></td>
                      <td className="muted">{r.stage}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableScroll>
          <div className="only-narrow">
            {rows.length === 0 ? emptyState : (
              <ul className="list-plain item-list" aria-label="Projects">
                {rows.map((r) => {
                  const band = bandFor(r.score);
                  return (
                    <li key={r.name}>
                      <div className="item-head">
                        <span className="item-title">{r.name}</span>
                        <span className="score-cell"><strong>{r.score}%</strong><span className={band.className}>{band.label}</span></span>
                      </div>
                      <p className="item-meta">{r.agency} · {r.state} · {r.units.toLocaleString('en-MY')} units · {r.stage}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="card split-side">
          <h2 className="card-title">Projects by stage</h2>
          {stageNames.map((n, i) => (
            <div key={n} className="stack gap-8">
              <div className="row between fs-md"><span>{n}</span><span className="fw-semibold">{counts[i]}</span></div>
              <div className="bar bar-md"><span style={{ width: `${Math.round((counts[i] / maxCount) * 100)}%` }} /></div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
