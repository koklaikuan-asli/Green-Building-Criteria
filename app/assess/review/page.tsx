import Link from 'next/link';
import Stepper from '@/components/Stepper';
import { WarnIcon } from '@/components/Icons';
import { pillarResults, sampleProject } from '@/lib/mockData';

const gaps = [
  { id: 'PA-04', title: 'Roof insulation', pillar: 'Passive architecture', href: '/assess/passive' },
  { id: 'EE-05', title: 'Envelope heat gain (OTTV)', pillar: 'Energy efficiency', href: '/assess/energy' },
  { id: 'WE-02', title: 'Rainwater harvesting', pillar: 'Water efficiency', href: '/assess/water' },
  { id: 'SM-02', title: 'Recycled or regional materials', pillar: 'Sustainable materials', href: '/assess/materials' },
];

const details = [
  ['Project', sampleProject.name],
  ['Agency', sampleProject.agency],
  ['State', sampleProject.state],
  ['Units', String(sampleProject.units)],
  ['Unit type', sampleProject.unitType],
  ['Stage', sampleProject.stage],
];

export default function ReviewPage() {
  return (
    <main className="wrap">
      <Stepper current={6} />

      <div className="stack gap-8">
        <span className="eyebrow">Step 6 of 6</span>
        <h1 className="title">Review your answers</h1>
        <p className="lead">Check the project details and fill any gaps before you see results. You can still see results with gaps, but unanswered criteria score 0.</p>
      </div>

      <div className="split">
        <div className="split-main" style={{ gap: 20 }}>
          <section className="stack gap-12" style={{ background: 'var(--amber-box)', border: '1px solid var(--amber-line)', borderRadius: 16, padding: 24 }}>
            <div className="row items-center gap-8">
              <WarnIcon />
              <h2 className="card-title" style={{ color: 'var(--amber-ink)' }}>{gaps.length} criteria not answered</h2>
            </div>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {gaps.map((g) => (
                <li key={g.id} className="row between items-center gap-8" style={{ padding: '6px 0', borderTop: '1px solid #F1DFC0' }}>
                  <span style={{ fontSize: 15 }}><strong>{g.id}</strong> {g.title} <span style={{ color: '#6B5A45' }}>· {g.pillar}</span></span>
                  <Link href={g.href} className="link-btn">Answer now</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="card stack" style={{ gap: 6 }}>
            <h2 className="card-title" style={{ marginBottom: 8 }}>Pillars</h2>
            {pillarResults.map((p) => (
              <div key={p.key} className="row items-center" style={{ gap: '8px 20px', padding: '10px 0', borderTop: '1px solid var(--line-soft)' }}>
                <span style={{ flex: '1 1 200px', fontSize: 15, fontWeight: 600 }}>{p.name}</span>
                <span className="text" style={{ flex: '0 0 150px' }}>{p.answered}</span>
                <div className="row items-center gap-8" style={{ flex: '1 1 160px', flexWrap: 'nowrap' }}>
                  <div className="bar" style={{ flex: 1 }}><span style={{ width: `${p.pct}%` }} /></div>
                  <span style={{ width: 40, fontSize: 14, fontWeight: 600, textAlign: 'right' }}>{p.pct}%</span>
                </div>
                <Link href={`/assess/${p.key}`} className="link-btn">Edit</Link>
              </div>
            ))}
          </section>

          <section className="card stack gap-12">
            <div className="row between items-center gap-12">
              <h2 className="card-title">Project details</h2>
              <Link href="/assess/project" className="link-btn">Edit</Link>
            </div>
            <dl className="form-grid" style={{ margin: 0, gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px 24px' }}>
              {details.map(([k, v]) => (
                <div key={k} className="stack" style={{ gap: 2 }}>
                  <dt className="small">{k}</dt>
                  <dd style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="split-side">
          <div className="card stack gap-12">
            <span className="eyebrow">Completeness</span>
            <span className="big" style={{ fontSize: 40 }}>15 of 19</span>
            <span className="text">criteria answered</span>
            <Link href="/results" className="btn btn-primary">See results</Link>
            <button type="button" className="btn btn-secondary">Export answers as JSON</button>
          </div>
          <p className="small" style={{ margin: 0 }}>Sample answers shown. Criteria set 2026.1 (draft).</p>
        </aside>
      </div>
    </main>
  );
}
