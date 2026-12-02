import { factorRegister } from '@/lib/mockData';

const weights = ['Passive architecture', 'Energy efficiency', 'Water efficiency', 'Sustainable materials'];
const bands = [
  { label: 'Not ready', cls: 'pill pill-red', range: '0 to 39%' },
  { label: 'Emerging', cls: 'pill pill-amber', range: '40 to 59%' },
  { label: 'Good', cls: 'pill pill-green', range: '60 to 79%' },
  { label: 'Strong', cls: 'pill pill-strong', range: '80 to 100%' },
];

export default function MethodologyPage() {
  return (
    <main className="wrap" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: 32, paddingTop: 40 }}>
      <nav aria-label="On this page" className="stack gap-4" style={{ flex: '1 1 220px', fontSize: 14 }}>
        <span className="small" style={{ fontWeight: 600, paddingBottom: 6 }}>On this page</span>
        <a href="#scoring" className="link-btn" style={{ paddingLeft: 0, textDecoration: 'none' }}>How the score works</a>
        <a href="#impact" className="link-btn" style={{ paddingLeft: 0, textDecoration: 'none' }}>How impact is estimated</a>
        <a href="#factors" className="link-btn" style={{ paddingLeft: 0, textDecoration: 'none' }}>Factor register</a>
        <a href="#versions" className="link-btn" style={{ paddingLeft: 0, textDecoration: 'none' }}>Versions and limits</a>
      </nav>

      <div className="stack" style={{ flex: '999 1 640px', minWidth: 0, gap: 28 }}>
        <div className="stack gap-8">
          <h1 className="title" style={{ fontSize: 36 }}>Methodology and assumptions</h1>
          <p className="lead" style={{ fontSize: 17, maxWidth: 720 }}>
            Every score and estimate in GACC can be traced to a criterion, a weight and a sourced factor. This page lists them all.
          </p>
        </div>

        <section id="scoring" className="card card-lg stack gap-16">
          <h2 className="section-title">How the score works</h2>
          <ol className="text stack gap-8" style={{ margin: 0, paddingLeft: 20, fontSize: 15 }}>
            <li>Each answer earns points, up to the criterion&apos;s maximum. Unanswered criteria earn 0.</li>
            <li>Pillar score = points earned ÷ points available in that pillar.</li>
            <li>Overall score = weighted sum of the four pillar scores.</li>
            <li>The overall score falls into one of four indicative bands.</li>
          </ol>
          <div className="row gap-24">
            <div className="table-box" style={{ flex: '1 1 280px' }}>
              <table className="data" style={{ fontSize: 14 }}>
                <caption style={{ textAlign: 'left', fontSize: 14, fontWeight: 600, paddingBottom: 8 }}>Pillar weights</caption>
                <thead><tr><th style={{ paddingLeft: 0 }}>Pillar</th><th className="num">Weight</th></tr></thead>
                <tbody>
                  {weights.map((w) => (
                    <tr key={w}><td style={{ paddingLeft: 0 }}>{w}</td><td className="num">25% (draft)</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="table-box" style={{ flex: '1 1 280px' }}>
              <table className="data" style={{ fontSize: 14 }}>
                <caption style={{ textAlign: 'left', fontSize: 14, fontWeight: 600, paddingBottom: 8 }}>Bands</caption>
                <thead><tr><th style={{ paddingLeft: 0 }}>Band</th><th className="num">Overall score</th></tr></thead>
                <tbody>
                  {bands.map((b) => (
                    <tr key={b.label}><td style={{ paddingLeft: 0 }}><span className={b.cls}>{b.label}</span></td><td className="num">{b.range}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="small" style={{ margin: 0 }}>Weights and band thresholds are drafts and need stakeholder sign-off.</p>
        </section>

        <section id="impact" className="card card-lg stack gap-12">
          <h2 className="section-title">How impact is estimated</h2>
          <p className="text" style={{ fontSize: 15 }}>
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
          <div className="table-box">
            <table className="data" style={{ minWidth: 640, fontSize: 14 }}>
              <thead>
                <tr><th style={{ paddingLeft: 0 }}>Factor</th><th>Value</th><th>Source</th><th>Effective</th><th>Status</th></tr>
              </thead>
              <tbody>
                {factorRegister.map((f) => (
                  <tr key={f.name}>
                    <td style={{ paddingLeft: 0, fontWeight: 600 }}>{f.name}</td>
                    <td className="muted">{f.value}</td>
                    <td className="muted">{f.source}</td>
                    <td className="muted">[date]</td>
                    <td><span className="pill pill-amber">{f.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="versions" className="card card-lg stack gap-12">
          <h2 className="section-title">Versions and limits</h2>
          <dl className="form-grid" style={{ margin: 0, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px 24px' }}>
            <div><dt className="small">Criteria set</dt><dd style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>2026.1 (draft) · 19 criteria</dd></div>
            <div><dt className="small">Factor set</dt><dd style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>2026.1 (draft)</dd></div>
          </dl>
          <p className="text" style={{ fontSize: 14 }}>
            Every saved result records both versions, so older results can be reproduced. GACC is an indicative pre-screening
            tool. It does not replace GBI Malaysia or GreenRE assessment and certification.
          </p>
        </section>
      </div>
    </main>
  );
}
