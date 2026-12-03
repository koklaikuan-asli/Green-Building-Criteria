'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import DraftScreen, { type ReadySession } from '@/components/DraftScreen';
import { WarnIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import Stepper, { reviewStepOf } from '@/components/Stepper';
import { Badge, Button, ButtonLink, Callout, Card, ProgressBar } from '@/components/ui';
import { reviewOf, type ProjectField } from '@/lib/assessment';
import { format, messages } from '@/lib/i18n';
import { resultsHref, stepHref } from '@/lib/routes';
import { developmentStageLabels, unitTypeLabels, type ProjectDetailsDraft } from '@/lib/schema';
import { downloadExport } from '@/lib/transfer/download';

// The Review step (issue #21): the draft's gaps, each pillar's progress and score, its project
// details, and the way on to Results. States are in docs/states.md, "Review".

const t = messages.review;

const fieldLabel: Record<ProjectField, string> = {
  name: t.fieldName,
  agency: t.fieldAgency,
  state: t.fieldState,
  units: t.fieldUnits,
  unitType: t.fieldUnitType,
  floorAreaM2: t.fieldFloorArea,
  householdSize: t.fieldHouseholdSize,
  stage: t.fieldStage,
};

/** A project detail as the summary shows it, or null when it isn't given. */
function shownValue(project: ProjectDetailsDraft, field: ProjectField): string | null {
  const v = project[field];
  if (v === undefined) return null;
  if (field === 'unitType') return unitTypeLabels[v as keyof typeof unitTypeLabels] ?? String(v);
  if (field === 'stage') return developmentStageLabels[v as keyof typeof developmentStageLabels] ?? String(v);
  if (field === 'floorAreaM2') return format(t.floorAreaValue, { n: v as number });
  return String(v);
}

export default function ReviewView({ draftId }: { draftId: string | null }) {
  return (
    <DraftScreen draftId={draftId} title={t.title}>
      {(session) => <Review session={session} />}
    </DraftScreen>
  );
}

function Review({ session }: { session: ReadySession }) {
  const { assessment, criteriaSet: set } = session.state;
  const review = useMemo(() => reviewOf(assessment, set), [assessment, set]);
  const { progress, gaps, pillars, projectProblems } = review;
  const step = reviewStepOf(assessment);
  const id = assessment.id;
  const nothing = progress.answered === 0;
  const blocked = projectProblems.length > 0;
  const firstPillar = set.pillars[0];

  return (
    <main className="wrap">
      <Stepper assessment={assessment} current={step} linkDraft />

      <div className="stack gap-8">
        <span className="eyebrow">{format(t.eyebrow, { step })}</span>
        <h1 className="title">{t.title}</h1>
        <p className="lead">{t.lead}</p>
      </div>

      {blocked && (
        <Notice
          tone="error"
          title={projectProblems.length === 1 ? t.projectTitleOne : format(t.projectTitleMany, { n: projectProblems.length })}
          actions={<ButtonLink href={stepHref('project', id)} small>{t.addProject}</ButtonLink>}
        >
          <p>{t.projectBody}</p>
        </Notice>
      )}

      <div className="split">
        <div className="split-main">
          {nothing ? (
            <Notice
              tone="warning"
              title={t.nothingTitle}
              actions={<ButtonLink href={stepHref(firstPillar.id, id)} small>{format(t.startWith, { name: firstPillar.name })}</ButtonLink>}
            >
              <p>{t.nothingBody}</p>
            </Notice>
          ) : gaps.length > 0 ? (
            <Callout tone="warning" as="section" className="stack gap-12">
              <div className="row items-center gap-8">
                <WarnIcon />
                <h2 className="card-title">{gaps.length === 1 ? t.gapsOne : format(t.gapsMany, { n: gaps.length })}</h2>
              </div>
              <ul className="list-plain list-rows">
                {gaps.map(({ criterion: c, pillar: p }) => (
                  <li key={c.id} className="row between items-center gap-8">
                    <span className="fs-base"><strong>{c.id}</strong> {c.title} <span className="amber-muted">· {p.name}</span></span>
                    <Link
                      href={`${stepHref(p.id, id)}#${c.id}`}
                      className="link-btn"
                      aria-label={format(t.answerNowLabel, { id: c.id, title: c.title })}
                    >
                      {t.answerNow}
                    </Link>
                  </li>
                ))}
              </ul>
            </Callout>
          ) : (
            <Notice tone="success" title={format(t.completeTitle, { n: progress.total })}>
              <p>{t.completeBody}</p>
            </Notice>
          )}

          <Card as="section" className="stack gap-8">
            <h2 className="card-title">{t.pillars}</h2>
            {pillars.map(({ pillar: p, answered, total, score }) => {
              const pct = Math.round(score.pct);
              return (
                <div key={p.id} className="progress-row">
                  <span className="progress-row-name">{p.name}</span>
                  <span className="text progress-row-count">{format(t.pillarAnswered, { answered, total })}</span>
                  <div className="progress-row-bar">
                    <ProgressBar percent={pct} width="fill" label={format(t.pillarScore, { name: p.name })} />
                    <span className="progress-row-pct">{pct}%</span>
                  </div>
                  <Link href={stepHref(p.id, id)} className="link-btn" aria-label={format(t.editPillar, { name: p.name })}>{t.edit}</Link>
                </div>
              );
            })}
          </Card>

          <Card as="section" className="stack gap-12">
            <div className="row between items-center gap-12">
              <h2 className="card-title">{t.projectDetails}</h2>
              <Link href={stepHref('project', id)} className="link-btn" aria-label={t.editProject}>{t.edit}</Link>
            </div>
            <dl className="facts">
              {(Object.keys(fieldLabel) as ProjectField[]).map((f) => {
                const value = shownValue(assessment.project, f);
                const problem = projectProblems.includes(f);
                return (
                  <div key={f}>
                    <dt className="small">{fieldLabel[f]}</dt>
                    <dd>
                      {problem && value === null && <Badge tone="red">{t.missing}</Badge>}
                      {problem && value !== null && <>{value} <Badge tone="red">{t.needsFixing}</Badge></>}
                      {!problem && (value ?? t.notGiven)}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Card>
        </div>

        <aside className="split-side">
          <Card className="stack gap-12">
            <span className="eyebrow">{t.completeness}</span>
            <span className="stat stat-md">{format(t.answeredCount, { answered: progress.answered, total: progress.total })}</span>
            <span className="text">{t.answeredLabel}</span>
            {blocked ? (
              <>
                <span className="btn btn-primary" role="link" aria-disabled="true" aria-describedby="results-blocked">{t.seeResults}</span>
                <p className="small" id="results-blocked">{t.seeResultsBlocked}</p>
              </>
            ) : (
              <ButtonLink href={resultsHref(id)} variant="primary">{t.seeResults}</ButtonLink>
            )}
            <Button onClick={() => downloadExport(assessment)}>{t.exportJson}</Button>
          </Card>
          <p className="small">{format(set.status === 'draft' ? t.setNoteDraft : t.setNote, { version: set.version })}</p>
        </aside>
      </div>
    </main>
  );
}
