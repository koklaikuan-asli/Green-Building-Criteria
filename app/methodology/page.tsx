import { currentCriteriaSet } from '@/config/criteria';
import { bandPillClass, factorRegister } from '@/lib/mockData';
import TableScroll from '@/components/TableScroll';

const set = currentCriteriaSet;
const draft = set.status === 'draft' ? ' (draft)' : '';

const weights = set.pillars.map((p) => ({ name: p.name, weight: `${Math.round(p.weight * 100)}%${draft}` }));

// Each band runs from its minPct up to one below the next band's (the top band to 100%).
const bands = set.bands.map((b, i) => ({
  label: b.label,
  cls: bandPillClass[b.id],
  range: `${b.minPct} to ${i + 1 < set.bands.length ? set.bands[i + 1].minPct - 1 : 100}%`,
}));

export default function MethodologyPage() {
  return (
    <main className="wrap layout-toc">
      <nav aria-label="On this page" className="toc">
        <span className="toc-title">On this page</span>
        <a href="#scoring">How the score works</a>
        <a href="#impact">How impact is estimated</a>
        <a href="#factors">Factor register</a>
        <a href="#versions">Versions and limits</a>
      </nav>

      <div className="toc-content">
        <div className="stack gap-8">
          <h1 className="title">Methodology and assumptions</h1>
          <p className="lead lead-lg">
            Every score and estimate in GACC can be traced to a criterion, a weight and a sourced factor. This page lists them all.
          </p>
        </div>

        <section id="scoring" className="card card-lg stack gap-16">
          <h2 className="section-title">How the score works</h2>
          <ol className="text list fs-base stack gap-8">
            <li>Each answer earns points, up to the criterion&apos;s maximum. Unanswered criteria earn 0.</li>
            <li>Pillar score = points earned ÷ points available in that pillar.</li>
            <li>Overall score = weighted sum of the four pillar scores.</li>
            <li>The overall score falls into one of four indicative bands.</li>
          </ol>
          <div className="row gap-24">
            <div className="table-box half">
              <table className="data data-compact data-flush">
                <caption>Pillar weights</caption>
                <thead><tr><th>Pillar</th><th className="num">Weight</th></tr></thead>
                <tbody>
                  {weights.map((w) => (
                    <tr key={w.name}><td>{w.name}</td><td className="num">{w.weight}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-box half">
              <table className="data data-compact data-flush">
                <caption>Bands</caption>
                <thead><tr><th>Band</th><th className="num">Overall score</th></tr></thead>
                <tbody>
                  {bands.map((b) => (
                    <tr key={b.label}><td><span className={b.cls}>{b.label}</span></td><td className="num">{b.range}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="small">Weights and band thresholds are drafts and need stakeholder sign-off.</p>
        </section>

        <section id="impact" className="card card-lg stack gap-12">
          <h2 className="section-title">How impact is estimated</h2>
          <p className="text fs-base">
            Savings come from the answers in Passive architecture, Energy efficiency and Water efficiency. Each result is shown
            as a low, central and high range.
          </p>
          <pre className="formula">{`saved kWh      = baseline kWh × saving %
saved RM       = tariff(baseline kWh) − tariff(baseline kWh − saved kWh)
carbon avoided = saved kWh × grid emission factor ÷ 1000
project total  = per-household value × number of units`}</pre>
          <p className="text">Electricity is priced with block tariffs, so savings come off the highest block a household uses first.</p>
        </section>

        <section id="factors" className="card card-lg stack gap-12">
          <h2 className="section-title">Factor register</h2>
          <TableScroll label="Factor register">
            <table className="data data-md data-compact data-flush">
              <thead>
                <tr><th>Factor</th><th>Value</th><th>Source</th><th>Effective</th><th>Status</th></tr>
              </thead>
              <tbody>
                {factorRegister.map((f) => (
                  <tr key={f.name}>
                    <td className="fw-semibold">{f.name}</td>
                    <td className="muted">{f.value}</td>
                    <td className="muted">{f.source}</td>
                    <td className="muted">[date]</td>
                    <td><span className="pill pill-amber">{f.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </section>

        <section id="versions" className="card card-lg stack gap-12">
          <h2 className="section-title">Versions and limits</h2>
          <dl className="facts">
            <div><dt className="small">Criteria set</dt><dd>{set.version}{draft} · {set.criteria.length} criteria</dd></div>
            <div><dt className="small">Factor set</dt><dd>2026.1 (draft)</dd></div>
          </dl>
          <p className="text">
            Every saved result records both versions, so older results can be reproduced. GACC is an indicative pre-screening
            tool. It does not replace GBI Malaysia or GreenRE assessment and certification.
          </p>
        </section>
      </div>
    </main>
  );
}
