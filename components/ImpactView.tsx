'use client';

import Link from 'next/link';
import { useState, type CSSProperties } from 'react';
import Notice from '@/components/Notice';
import ResultsHeader from '@/components/ResultsHeader';
import { ResultScreen } from '@/components/ScorecardView';
import { Badge, ButtonLink, Callout, Card, DataTable } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import {
  factorStatusTone,
  factorWarning,
  formatImpact,
  impactFigures,
  rangeBar,
  unconfirmedCount,
  type ImpactFigure,
  type ImpactFigureId,
  type ImpactScope,
} from '@/lib/results';
import { resultsHref, stepHref } from '@/lib/routes';
import type { Assessment, AssessmentResult, FactorStatus, FactorUsed, ImpactResult, ProjectDetails } from '@/lib/schema';

// The Impact estimate (issues #5, #23): yearly savings per household or for the whole project,
// as ranges, with the factors behind them, from the assessment result (#11, #13). States are
// in docs/states.md, "Impact estimate".

const t = messages.impact;
const locale = messages.meta.locale;

/** Project detail names, as the Project details form labels them. */
const fieldLabel: Record<keyof ProjectDetails, string> = {
  name: messages.projectForm.name,
  agency: messages.projectForm.agency,
  state: messages.projectForm.state,
  units: messages.projectForm.units,
  unitType: messages.projectForm.unitType,
  floorAreaM2: messages.projectForm.floorArea,
  householdSize: messages.projectForm.householdSize,
  stage: messages.projectForm.stage,
};

const figureName: Record<ImpactFigureId, string> = {
  electricity: t.electricity,
  bill: t.bill,
  cost: t.cost,
  carbon: t.carbon,
  water: t.water,
};

/** The line under each figure. The whole-project lines fill in {n}, the number of units. */
const figureLine: Record<ImpactScope, Record<ImpactFigureId, string>> = {
  household: { electricity: t.perYear, bill: t.billPerYear, cost: t.ofBill, carbon: t.carbonPerYear, water: t.perYear },
  project: { electricity: t.perYearUnits, bill: t.billPerYearHouseholds, cost: t.ofBill, carbon: t.carbonPerYearUnits, water: t.perYearUnits },
};

const statusLabel: Record<FactorStatus, string> = {
  'to-source': t.toSource,
  'to-confirm': t.toConfirm,
  draft: t.draft,
  confirmed: t.confirmed,
};

export default function ImpactView({ draftId }: { draftId: string | null }) {
  return (
    <ResultScreen draftId={draftId} title={t.titlePlain}>
      {(session, result) => <Impact assessment={session.state.assessment} result={result} />}
    </ResultScreen>
  );
}

function Figure({ figure, scope, units }: { figure: ImpactFigure; scope: ImpactScope; units: number }) {
  const { id, unit, range } = figure;
  const line = format(figureLine[scope][id], { n: units.toLocaleString(locale) });
  const bar = rangeBar(range);
  const barStyle = bar ? ({ '--range-low': `${bar.low}%`, '--range-mid': `${bar.central}%` } as CSSProperties) : undefined;
  return (
    <Card as="section" padding="compact" className="stack gap-8" aria-labelledby={`figure-${id}`}>
      <span className="eyebrow" id={`figure-${id}`}>{figureName[id]}</span>
      <span className="stat stat-sm">{formatImpact(range.central, unit, locale)}</span>
      <span className="text">{line}</span>
      {bar && <div className="range" style={barStyle} aria-hidden="true" />}
      <span className="small">
        {format(t.range, { low: formatImpact(range.low, unit, locale), high: formatImpact(range.high, unit, locale) })}
      </span>
    </Card>
  );
}

function Source({ f }: { f: FactorUsed }) {
  if (!f.source) return <>{t.noSource}</>;
  const name = [f.source.name, f.source.ref].filter(Boolean).join(', ');
  return (
    <>
      {f.source.url ? <a href={f.source.url} target="_blank" rel="noreferrer">{name}</a> : name}
      {f.effectiveDate && <>, {format(t.effective, { date: f.effectiveDate })}</>}
    </>
  );
}

function FactorNotice({ impact }: { impact: ImpactResult }) {
  const warning = factorWarning(impact);
  if (!warning) return null;
  const title = warning === 'unsourced'
    ? t.unsourcedTitle
    : format(t.unconfirmedTitle, { n: unconfirmedCount(impact), total: impact.factorsUsed.length });
  return (
    <Notice tone="warning" title={title}>
      <p>
        {warning === 'unsourced' ? t.unsourcedBody : t.unconfirmedBody}{' '}
        <Link href="/methodology#factors">{t.registerLink}</Link>
      </p>
    </Notice>
  );
}

function Impact({ assessment, result }: { assessment: Assessment; result: AssessmentResult }) {
  const [scope, setScope] = useState<ImpactScope>('household');
  const { impact, score } = result;
  const id = assessment.id;
  const total = score.criteria.length;
  const unanswered = score.unanswered.length;

  return (
    <main className="wrap page-tight">
      <ResultsHeader active="impact" assessment={assessment} factorSetVersion={result.factorSetVersion} />

      {impact ? (
        <FactorNotice impact={impact} />
      ) : (
        <Notice
          tone="error"
          title={t.missingTitle}
          actions={<ButtonLink href={stepHref('project', id)} small>{t.missingAction}</ButtonLink>}
        >
          <p>{format(t.missingBody, { fields: result.impactMissing.map((f) => fieldLabel[f]).join(', ') })}</p>
        </Notice>
      )}

      <div className="row between items-center gap-12">
        <h2 className="section-title">{t.savingsTitle}</h2>
        {impact && (
          <div role="group" aria-label={t.scopeLabel} className="segmented">
            <button type="button" aria-pressed={scope === 'household'} onClick={() => setScope('household')}>{t.household}</button>
            <button type="button" aria-pressed={scope === 'project'} onClick={() => setScope('project')}>{t.project}</button>
          </div>
        )}
      </div>

      {impact ? (
        <div className="grid-auto">
          {impactFigures(impact, scope).map((f) => <Figure key={f.id} figure={f} scope={scope} units={impact.units} />)}
        </div>
      ) : (
        <Card className="empty-state">
          <h3 className="card-title">{t.noEstimateTitle}</h3>
          <p className="text">{t.noEstimateBody}</p>
        </Card>
      )}

      <div className="split">
        <Card as="section" padding="lg" className="split-main" aria-labelledby="assumptions-title">
          <h2 className="card-title" id="assumptions-title">{t.assumptionsTitle}</h2>
          {impact ? (
            <DataTable label={t.assumptions} minWidth="md" compact flush>
              <thead>
                <tr><th>{t.colFactor}</th><th>{t.colValue}</th><th>{t.colSource}</th><th>{t.colStatus}</th></tr>
              </thead>
              <tbody>
                {impact.factorsUsed.map((f) => (
                  <tr key={f.factorId}>
                    <td className="fw-semibold">{f.name}</td>
                    <td className="muted">{f.valueText}</td>
                    <td className="muted"><Source f={f} /></td>
                    <td><Badge tone={factorStatusTone[f.status]}>{statusLabel[f.status]}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          ) : (
            <p className="text">{t.noAssumptions}</p>
          )}
          <Link href="/methodology#impact" className="link-btn link-flush self-start">{t.methodLink}</Link>
        </Card>

        <Callout as="aside" className="split-side">
          <h2 className="subheading">{t.driversTitle}</h2>
          <p className="text">{t.driversBody}</p>
          <Link href={resultsHref(id)} className="link-btn link-flush">{t.driversLink}</Link>
        </Callout>
      </div>

      {impact && unanswered > 0 && <p className="small">{format(t.unansweredNote, { n: unanswered, total })}</p>}

      <p className="small">{t.disclaimer}</p>
      <p className="small">{format(t.versions, { factors: result.factorSetVersion })}</p>
    </main>
  );
}
