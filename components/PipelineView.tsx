'use client';

import { useRef, useState } from 'react';
import { InfoIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import { Badge, Button, Card, DataTable } from '@/components/ui';
import { currentCriteriaSet } from '@/config/criteria';
import { format, messages } from '@/lib/i18n';
import { agencyFilters, bandOf, countByStage, filterByAgency, summarize, type AgencyFilter } from '@/lib/pipeline';
import { NO_PROJECTS_AGENCY, pipelineRepositoryFor } from '@/lib/pipeline/mockStates';
import { usePipeline } from '@/lib/pipeline/usePipeline';
import { bandTone } from '@/lib/results';
import { developmentStageLabels, type PipelineProject } from '@/lib/schema';

// The Agency pipeline (issues #16, #25): mock projects read through the PipelineRepository,
// with the agency filter, summary figures, projects table and projects-by-stage chart worked
// out by lib/pipeline. Stays mock data with the "Mock data" banner in the MVP (goal G4).
// States are in docs/states.md, "Agency pipeline".

const t = messages.pipeline;
const locale = messages.meta.locale;
const set = currentCriteriaSet;

const number = (n: number) => n.toLocaleString(locale);

/** The project's score and band pill. */
function Score({ project }: { project: PipelineProject }) {
  const id = bandOf(project, set);
  return (
    <span className="score-cell">
      <strong>{format(t.pct, { n: Math.round(project.overallPct) })}</strong>
      <Badge tone={bandTone[id]}>{set.bands.find((b) => b.id === id)?.label ?? id}</Badge>
    </span>
  );
}

export default function PipelineView({ state }: { state: string }) {
  const [agency, setAgency] = useState<AgencyFilter>(state === 'no-projects' ? NO_PROJECTS_AGENCY : 'All');
  const allChip = useRef<HTMLButtonElement>(null);
  const pipeline = usePipeline(pipelineRepositoryFor(state));
  const loaded = pipeline.status === 'ready';

  // The empty-state button disappears once projects show, so keep keyboard focus on the filter.
  const showAll = () => {
    setAgency('All');
    allChip.current?.focus();
  };
  const rows = loaded ? filterByAgency(pipeline.projects, agency) : [];
  const summary = summarize(rows, set);
  const counts = countByStage(rows);
  const maxCount = Math.max(1, ...counts.map((c) => c.count));

  const kpis = [
    { label: t.kpiProjects, value: loaded ? number(summary.projects) : t.none, note: t.kpiProjectsNote },
    { label: t.kpiUnits, value: loaded ? number(summary.totalUnits) : t.none, note: t.kpiUnitsNote },
    {
      label: t.kpiAverage,
      value: summary.averagePct === null ? t.none : format(t.pct, { n: Math.round(summary.averagePct) }),
      note: t.kpiAverageNote,
    },
    {
      label: t.kpiGood,
      value: loaded ? format(t.kpiGoodValue, { n: summary.goodOrBetter, total: summary.projects }) : t.none,
      note: format(t.kpiGoodNote, { pct: summary.goodMinPct }),
    },
  ];

  const emptyState = (
    <div className="empty-state">
      <h3 className="card-title">{agency === 'All' ? t.emptyTitleAll : format(t.emptyTitleAgency, { agency })}</h3>
      <p className="text">{t.emptyBody}</p>
      <Button small onClick={showAll}>{t.showAll}</Button>
    </div>
  );

  return (
    <main className="wrap page-tight" aria-busy={pipeline.status === 'loading'}>
      <div className="notice items-center">
        <InfoIcon />
        <p><strong>{t.mockLead}</strong> {t.mockBody}</p>
      </div>

      {pipeline.status === 'failed' && (
        <Notice tone="error" title={t.failedTitle}>
          <p>{t.failedBody}</p>
        </Notice>
      )}

      <div className="row between items-end gap-16">
        <div className="stack gap-8">
          <h1 className="title">{t.title}</h1>
          <p className="lead">{t.lead}</p>
        </div>
        <div role="group" aria-label={t.filterLabel} className="row gap-8">
          {agencyFilters.map((a) => (
            <button
              key={a}
              ref={a === 'All' ? allChip : undefined}
              type="button"
              className="chip"
              aria-pressed={agency === a}
              onClick={() => setAgency(a)}
            >
              {a === 'All' ? t.allAgencies : a}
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
        <Card as="section" padding="flush" className="split-main" aria-labelledby="projects-title">
          <h2 className="card-title card-flush-title" id="projects-title">{t.projectsTitle}</h2>
          <DataTable label={t.projectsTitle} minWidth="lg" boxClassName="only-wide">
            <thead>
              <tr>
                <th>{t.colProject}</th>
                <th>{t.colAgency}</th>
                <th>{t.colState}</th>
                <th className="num">{t.colUnits}</th>
                <th>{t.colScore}</th>
                <th>{t.colStage}</th>
              </tr>
            </thead>
            <tbody>
              {loaded && rows.length === 0 && (
                <tr>
                  <td colSpan={6}>{emptyState}</td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="fw-semibold">{r.name}</td>
                  <td className="muted">{r.agency}</td>
                  <td className="muted">{r.state}</td>
                  <td className="num muted">{number(r.units)}</td>
                  <td><Score project={r} /></td>
                  <td className="muted">{developmentStageLabels[r.stage]}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
          <div className="only-narrow">
            {loaded && rows.length === 0 ? emptyState : (
              <ul className="list-plain item-list" aria-label={t.projectsTitle}>
                {rows.map((r) => (
                  <li key={r.id}>
                    <div className="item-head">
                      <span className="item-title">{r.name}</span>
                      <Score project={r} />
                    </div>
                    <p className="item-meta">
                      {format(t.itemMeta, { agency: r.agency, state: r.state, units: number(r.units), stage: developmentStageLabels[r.stage] })}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card as="section" className="split-side" aria-labelledby="stage-title">
          <h2 className="card-title" id="stage-title">{t.stageTitle}</h2>
          {/* The chart's text alternative is the list itself: each stage and its count are text; the bars only repeat them. */}
          <ul role="list" className="list-plain stack gap-16" aria-labelledby="stage-title">
            {counts.map(({ stage, count }) => (
              <li key={stage} className="stack gap-8">
                <div className="row between fs-md"><span>{developmentStageLabels[stage]}</span><span className="fw-semibold">{count}</span></div>
                <div className="bar bar-md" aria-hidden="true"><span style={{ width: `${(count / maxCount) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </main>
  );
}
