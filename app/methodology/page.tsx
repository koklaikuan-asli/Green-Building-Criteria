import { currentCriteriaSet } from '@/config/criteria';
import { allFactors, currentFactorSet } from '@/config/factors';
import { Badge, Card, DataTable } from '@/components/ui';
import { format, messages } from '@/lib/i18n';
import {
  bandRanges,
  bandTone,
  factorRegister,
  factorStatusTone,
  isDraftFactorSet,
  pillarWeights,
  savingPillars,
  type FactorRow,
} from '@/lib/results';
import type { FactorStatus } from '@/lib/schema';

// Methodology and assumptions (issue #24). Every table is read from the current criteria set
// (config/criteria, #7) and factor set (config/factors, #8), so the page can't drift from the
// scoring and impact engines. The formulas follow ARCHITECTURE.md §5.3.

const t = messages.methodology;
const listFormat = new Intl.ListFormat(messages.meta.locale, { type: 'conjunction' });

const statusLabel: Record<FactorStatus, string> = {
  'to-source': t.toSource,
  'to-confirm': t.toConfirm,
  draft: t.draft,
  confirmed: t.confirmed,
};

function Value({ value }: { value: FactorRow['value'] }) {
  switch (value.kind) {
    case 'unsourced':
      return <>{t.notSourced}</>;
    case 'savings':
      return <>{format(t.savingsTable, { entries: value.entries, criteria: value.criteria })}</>;
    case 'text':
      return <>{value.text}</>;
  }
}

function Source({ source }: { source: FactorRow['source'] }) {
  if (!source) return <>{t.noSource}</>;
  const name = [source.name, source.ref].filter(Boolean).join(', ');
  return source.url ? <a href={source.url} target="_blank" rel="noreferrer">{name}</a> : <>{name}</>;
}

export default function MethodologyPage() {
  const criteria = currentCriteriaSet;
  const factors = currentFactorSet;
  const criteriaDraft = criteria.status === 'draft';
  const factorsDraft = isDraftFactorSet(factors);
  const suffix = criteriaDraft ? t.draftSuffix : '';
  const register = factorRegister(factors);

  return (
    <main className="wrap layout-toc">
      <nav aria-label={t.tocLabel} className="toc">
        <span className="toc-title">{t.tocLabel}</span>
        <a href="#scoring">{t.tocScoring}</a>
        <a href="#impact">{t.tocImpact}</a>
        <a href="#factors">{t.tocFactors}</a>
        <a href="#versions">{t.tocVersions}</a>
      </nav>

      <div className="toc-content">
        <div className="stack gap-8">
          <h1 className="title">{t.title}</h1>
          <p className="lead lead-lg">{t.lead}</p>
        </div>

        <Card as="section" id="scoring" padding="lg" className="stack gap-16" aria-labelledby="scoring-title">
          <h2 className="section-title" id="scoring-title">{t.scoringTitle}</h2>
          <ol className="text list fs-base stack gap-8">
            <li>{t.scoringStep1}</li>
            <li>{t.scoringStep2}</li>
            <li>{format(t.scoringStep3, { n: criteria.pillars.length })}</li>
            <li>{format(t.scoringStep4, { n: criteria.bands.length })}</li>
          </ol>
          <div className="row gap-24">
            <DataTable label={t.weights} compact flush boxClassName="half">
              <caption>{t.weights}</caption>
              <thead><tr><th>{t.colPillar}</th><th className="num">{t.colWeight}</th></tr></thead>
              <tbody>
                {pillarWeights(criteria).map((w) => (
                  <tr key={w.id}><td>{w.name}</td><td className="num">{format(t.weight, { pct: w.pct })}{suffix}</td></tr>
                ))}
              </tbody>
            </DataTable>
            <DataTable label={t.bands} compact flush boxClassName="half">
              <caption>{t.bands}</caption>
              <thead><tr><th>{t.colBand}</th><th className="num">{t.colRange}</th></tr></thead>
              <tbody>
                {bandRanges(criteria).map((b) => (
                  <tr key={b.id}>
                    <td><Badge tone={bandTone[b.id]}>{b.label}</Badge></td>
                    <td className="num">{format(t.range, { from: b.from, to: b.to })}{suffix}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          {criteriaDraft && <p className="small">{format(t.draftNote, { version: criteria.version })}</p>}
        </Card>

        <Card as="section" id="impact" padding="lg" className="stack gap-12" aria-labelledby="impact-title">
          <h2 className="section-title" id="impact-title">{t.impactTitle}</h2>
          <p className="text fs-base">{format(t.impactLead, { pillars: listFormat.format(savingPillars(criteria, factors)) })}</p>
          {/* Scrolls sideways on phones, so it can take focus and be scrolled with the arrow keys. */}
          <pre className="formula" tabIndex={0} role="region" aria-label={t.formulaLabel}>{t.formula}</pre>
          <p className="text">{t.tariffNote}</p>
          <p className="text">{t.waterNote}</p>
        </Card>

        <Card as="section" id="factors" padding="lg" className="stack gap-12" aria-labelledby="factors-title">
          <h2 className="section-title" id="factors-title">{t.factorsTitle}</h2>
          <p className="text">{format(t.factorsLead, { version: factors.version })}</p>
          <DataTable label={t.factorsTable} minWidth="md" compact flush>
            <thead>
              <tr><th>{t.colFactor}</th><th>{t.colValue}</th><th>{t.colSource}</th><th>{t.colEffective}</th><th>{t.colStatus}</th></tr>
            </thead>
            <tbody>
              {register.map((f) => (
                <tr key={f.id}>
                  <td className="fw-semibold">{f.name}</td>
                  <td className="muted"><Value value={f.value} /></td>
                  <td className="muted"><Source source={f.source} /></td>
                  <td className="muted">{f.effectiveDate ?? t.noDate}</td>
                  <td><Badge tone={factorStatusTone[f.status]}>{statusLabel[f.status]}</Badge></td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </Card>

        <Card as="section" id="versions" padding="lg" className="stack gap-12" aria-labelledby="versions-title">
          <h2 className="section-title" id="versions-title">{t.versionsTitle}</h2>
          <dl className="facts">
            <div>
              <dt className="small">{t.criteriaSet}</dt>
              <dd>
                {format(t.criteriaSetValue, { version: criteria.version, n: criteria.criteria.length })}
                {criteriaDraft && <> <Badge tone="amber">{t.draftBadge}</Badge></>}
              </dd>
            </div>
            <div>
              <dt className="small">{t.factorSet}</dt>
              <dd>
                {format(t.factorSetValue, { version: factors.version, n: allFactors(factors).length })}
                {factorsDraft && <> <Badge tone="amber">{t.draftBadge}</Badge></>}
              </dd>
            </div>
          </dl>
          {factorsDraft && <p className="small">{format(t.factorSetDraftNote, { version: factors.version })}</p>}
          <p className="text">{t.limits}</p>
        </Card>
      </div>
    </main>
  );
}
