'use client';

import { useState } from 'react';
import { InfoIcon } from '@/components/Icons';
import { bandFor, pipelineProjects } from '@/lib/mockData';

const agencies = ['All', 'KPKT GLC', 'PR1MA', 'SPNB'] as const;
type AgencyFilter = (typeof agencies)[number];
const stageNames = ['Planning', 'Design', 'Tender', 'Construction'] as const;

export default function PipelinePage() {
  const [agency, setAgency] = useState<AgencyFilter>('All');
  const rows = pipelineProjects.filter((p) => agency === 'All' || p.agency === agency);

  const units = rows.reduce((s, r) => s + r.units, 0);
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length) : 0;
  const good = rows.filter((r) => r.score >= 60).length;
  const counts = stageNames.map((n) => rows.filter((r) => r.stage === n).length);
  const maxCount = Math.max(1, ...counts);

  const kpis = [
    { label: 'Projects screened', value: String(rows.length), note: 'Mock data' },
    { label: 'Housing units', value: units.toLocaleString('en-MY'), note: 'Across screened projects' },
    { label: 'Average score', value: `${avg}%`, note: 'Indicative pre-screen' },
    { label: 'Good or better', value: `${good} of ${rows.length}`, note: 'Score of 60% or more' },
  ];

  return (
    <main className="wrap" style={{ gap: 24 }}>
      <div className="notice" style={{ alignItems: 'center' }}>
        <InfoIcon />
        <p><strong>Mock data.</strong> This view shows example projects only. It is not connected to any agency system yet.</p>
      </div>

      <div className="row between items-end gap-16">
        <div className="stack" style={{ gap: 6 }}>
          <h1 className="title">Agency pipeline</h1>
          <p className="lead">Green pre-screening across the RMK-13 affordable housing pipeline.</p>
        </div>
        <div role="group" aria-label="Filter by agency" className="row gap-8">
          {agencies.map((a) => (
            <button key={a} type="button" className="chip" aria-pressed={agency === a} onClick={() => setAgency(a)}>
              {a === 'All' ? 'All agencies' : a}
            </button>
          ))}
        </div>
      </div>

      <div className="grid-auto">
        {kpis.map((k) => (
          <div key={k.label} className="card stack" style={{ padding: 22, gap: 6 }}>
            <span className="eyebrow">{k.label}</span>
            <span className="big" style={{ fontSize: 36, lineHeight: 1.1 }}>{k.value}</span>
            <span className="small">{k.note}</span>
          </div>
        ))}
      </div>

      <div className="split">
        <section className="card split-main" style={{ padding: '8px 0 0', gap: 0 }}>
          <h2 className="card-title" style={{ padding: '18px 24px 8px' }}>Projects</h2>
          <div className="table-box">
            <table className="data" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th style={{ paddingLeft: 24 }}>Project</th>
                  <th>Agency</th>
                  <th>State</th>
                  <th className="num">Units</th>
                  <th>Pre-screen</th>
                  <th style={{ paddingRight: 24 }}>Stage</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const band = bandFor(r.score);
                  return (
                    <tr key={r.name}>
                      <td style={{ paddingLeft: 24, fontWeight: 600 }}>{r.name}</td>
                      <td className="muted">{r.agency}</td>
                      <td className="muted">{r.state}</td>
                      <td className="num muted">{r.units.toLocaleString('en-MY')}</td>
                      <td style={{ whiteSpace: 'nowrap' }}><strong>{r.score}%</strong> <span className={band.className} style={{ marginLeft: 6 }}>{band.label}</span></td>
                      <td className="muted" style={{ paddingRight: 24 }}>{r.stage}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card split-side stack" style={{ gap: 14 }}>
          <h2 className="card-title">Projects by stage</h2>
          {stageNames.map((n, i) => (
            <div key={n} className="stack" style={{ gap: 6 }}>
              <div className="row between" style={{ fontSize: 14 }}><span>{n}</span><span style={{ fontWeight: 600 }}>{counts[i]}</span></div>
              <div className="bar" style={{ height: 10 }}><span style={{ width: `${Math.round((counts[i] / maxCount) * 100)}%` }} /></div>
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
