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
        <div className="split-main">
          <section className="callout-warning stack gap-12">
            <div className="row items-center gap-8">
              <WarnIcon />
              <h2 className="card-title">{gaps.length} criteria not answered</h2>
            </div>
            <ul className="list-plain list-rows">
              {gaps.map((g) => (
                <li key={g.id} className="row between items-center gap-8">
                  <span className="fs-base"><strong>{g.id}</strong> {g.title} <span className="amber-muted">· {g.pillar}</span></span>
                  <Link href={g.href} className="link-btn">Answer now</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="card stack gap-8">
            <h2 className="card-title">Pillars</h2>
            {pillarResults.map((p) => (
              <div key={p.key} className="progress-row">
                <span className="progress-row-name">{p.name}</span>
                <span className="text progress-row-count">{p.answered}</span>
                <div className="progress-row-bar">
                  <div className="bar bar-fill"><span style={{ width: `${p.pct}%` }} /></div>
                  <span className="progress-row-pct">{p.pct}%</span>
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
            <dl className="facts">
              {details.map(([k, v]) => (
                <div key={k}>
                  <dt className="small">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <aside className="split-side">
          <div className="card stack gap-12">
            <span className="eyebrow">Completeness</span>
            <span className="stat stat-md">15 of 19</span>
            <span className="text">criteria answered</span>
            <Link href="/results" className="btn btn-primary">See results</Link>
            <button type="button" className="btn btn-secondary">Export answers as JSON</button>
          </div>
          <p className="small">Sample answers shown. Criteria set 2026.1 (draft).</p>
        </aside>
      </div>
    </main>
  );
}
