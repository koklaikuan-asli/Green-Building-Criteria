'use client';

import { useRef, useState } from 'react';
import { InfoIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import { currentCriteriaSet } from '@/config/criteria';
import { bandPillClass } from '@/lib/mockData';
import { agencyFilters, bandOf, countByStage, filterByAgency, summarize, type AgencyFilter } from '@/lib/pipeline';
import { usePipeline } from '@/lib/pipeline/usePipeline';
import { developmentStageLabels, type PipelineProject } from '@/lib/schema';
import { Button, Card, DataTable, ProgressBar } from '@/components/ui';

const set = currentCriteriaSet;

/** The project's band, as a label and pill style. */
function bandPill(p: PipelineProject) {
  const id = bandOf(p, set);
  return { label: set.bands.find((b) => b.id === id)?.label ?? id, className: bandPillClass[id] };
}

export default function PipelineView({ state }: { state: string }) {
  // "no-projects" shows the empty result for one agency (mockup state, issue #3).
  const noProjects = state === 'no-projects';
  const [agency, setAgency] = useState<AgencyFilter>(noProjects ? 'SPNB' : 'All');
  const allChip = useRef<HTMLButtonElement>(null);
  const pipeline = usePipeline();
  const loaded = pipeline.status === 'ready';

  // The empty-state button disappears once projects show, so keep keyboard focus on the filter.
  const showAll = () => {
    setAgency('All');
    allChip.current?.focus();
  };
  const all = loaded ? pipeline.projects : [];
  const rows = noProjects && agency === 'SPNB' ? [] : filterByAgency(all, agency);

  const summary = summarize(rows, set);
  const counts = countByStage(rows);
  const maxCount = Math.max(1, ...counts.map((c) => c.count));
  const dash = '–';

  const kpis = [
    { label: 'Projects screened', value: loaded ? String(summary.projects) : dash, note: 'Mock data' },
    { label: 'Housing units', value: loaded ? summary.totalUnits.toLocaleString('en-MY') : dash, note: 'Across screened projects' },
    { label: 'Average score', value: summary.averagePct === null ? dash : `${Math.round(summary.averagePct)}%`, note: 'Indicative pre-screen' },
    { label: 'Good or better', value: loaded ? `${summary.goodOrBetter} of ${summary.projects}` : dash, note: `Score of ${summary.goodMinPct}% or more` },
  ];

  const emptyState = (
    <div className="empty-state">
      <h3 className="card-title">No {agency === 'All' ? '' : `${agency} `}projects screened yet</h3>
      <p className="text">Projects appear here once the agency has run a pre-screen. Choose another agency, or show all agencies.</p>
      <Button small onClick={showAll}>Show all agencies</Button>
    </div>
  );

  return (
    <main className="wrap page-tight" aria-busy={pipeline.status === 'loading'}>
      <div className="notice items-center">
        <InfoIcon />
        <p><strong>Mock data.</strong> This view shows example projects only. It is not connected to any agency system yet.</p>
      </div>

      {pipeline.status === 'failed' && (
        <Notice tone="error" title="The pipeline projects couldn’t be loaded">
          <p>Reload the page to try again.</p>
        </Notice>
      )}

      <div className="row between items-end gap-16">
        <div className="stack gap-8">
          <h1 className="title">Agency pipeline</h1>
          <p className="lead">Green pre-screening across the RMK-13 affordable housing pipeline.</p>
        </div>
        <div role="group" aria-label="Filter by agency" className="row gap-8">
          {agencyFilters.map((a) => (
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
          <Card key={k.label} padding="compact" className="stack gap-8">
            <span className="eyebrow">{k.label}</span>
            <span className="stat stat-sm">{k.value}</span>
            <span className="small">{k.note}</span>
          </Card>
        ))}
      </div>

      <div className="split">
        <Card as="section" padding="flush" className="split-main">
          <h2 className="card-title card-flush-title">Projects</h2>
          <DataTable label="Projects" minWidth="lg" boxClassName="only-wide">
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
              {loaded && rows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    {emptyState}
                  </td>
                </tr>
              )}
              {rows.map((r) => {
                const band = bandPill(r);
                return (
                  <tr key={r.id}>
                    <td className="fw-semibold">{r.name}</td>
                    <td className="muted">{r.agency}</td>
                    <td className="muted">{r.state}</td>
                    <td className="num muted">{r.units.toLocaleString('en-MY')}</td>
                    <td><span className="score-cell"><strong>{Math.round(r.overallPct)}%</strong><span className={band.className}>{band.label}</span></span></td>
                    <td className="muted">{developmentStageLabels[r.stage]}</td>
                  </tr>
                );
              })}
            </tbody>
          </DataTable>
          <div className="only-narrow">
            {loaded && rows.length === 0 ? emptyState : (
              <ul className="list-plain item-list" aria-label="Projects">
                {rows.map((r) => {
                  const band = bandPill(r);
                  return (
                    <li key={r.id}>
                      <div className="item-head">
                        <span className="item-title">{r.name}</span>
                        <span className="score-cell"><strong>{Math.round(r.overallPct)}%</strong><span className={band.className}>{band.label}</span></span>
                      </div>
                      <p className="item-meta">{r.agency} · {r.state} · {r.units.toLocaleString('en-MY')} units · {developmentStageLabels[r.stage]}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Card>

        <Card as="section" className="split-side">
          <h2 className="card-title">Projects by stage</h2>
          {counts.map(({ stage, count }) => (
            <div key={stage} className="stack gap-8">
              <div className="row between fs-md"><span>{developmentStageLabels[stage]}</span><span className="fw-semibold">{count}</span></div>
              <ProgressBar percent={(count / maxCount) * 100} size="md" label={developmentStageLabels[stage]} />
            </div>
          ))}
        </Card>
      </div>
    </main>
  );
}
