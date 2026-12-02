import Link from 'next/link';
import ResultsHeader from '@/components/ResultsHeader';
import { gains, pillarResults } from '@/lib/mockData';

const overall = 57;

export default function ResultsPage() {
  return (
    <main className="wrap page-tight">
      <ResultsHeader active="scorecard" />

      <div className="split items-stretch">
        <section className="card card-lg split-side split-side-wide">
          <span className="eyebrow">Overall score</span>
          <div className="row items-baseline gap-12">
            <span className="stat stat-xl">{overall}%</span>
            <span className="pill pill-amber pill-lg">Emerging</span>
          </div>
          <div className="stack gap-8">
            <div className="band-scale">
              <div /><div /><div /><div />
              <span className="band-marker" style={{ left: `${overall}%` }} />
            </div>
            <div className="band-labels"><span>Not ready</span><span>Emerging</span><span>Good</span><span>Strong</span></div>
          </div>
          <p className="text">Weighted across the four pillars (draft weights, 25% each). 4 of 19 criteria were not answered and scored 0.</p>
          <p className="small divider-top">
            Indicative pre-screening only. This is not a GBI Malaysia or GreenRE rating.
          </p>
        </section>

        <section className="card card-lg split-main">
          <h2 className="card-title">Score by pillar</h2>
          {pillarResults.map((p) => (
            <div key={p.key} className="stack gap-8">
              <div className="row between gap-12 fs-base">
                <span className="fw-semibold">{p.name}</span>
                <span className="muted">{p.points} · <strong className="ink">{p.pct}%</strong></span>
              </div>
              <div className="bar bar-lg"><span style={{ width: `${p.pct}%` }} /></div>
            </div>
          ))}
        </section>
      </div>

      <section className="card card-lg stack gap-16">
        <div className="row between items-baseline gap-8">
          <h2 className="card-title">Where to gain points</h2>
          <span className="small">Sorted by gain to the overall score</span>
        </div>
        <div className="table-box">
          <table className="data data-md data-flush">
            <thead>
              <tr>
                <th>Criterion</th>
                <th>Pillar</th>
                <th>Now</th>
                <th className="num">Overall gain if maxed</th>
              </tr>
            </thead>
            <tbody>
              {gains.map((g) => (
                <tr key={g.id}>
                  <td><strong>{g.id}</strong> {g.title}</td>
                  <td className="muted">{g.pillar}</td>
                  <td className="muted">{g.now}</td>
                  <td className="num positive">{g.gain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn btn-secondary btn-sm self-start">Show all 19 criteria</button>
      </section>

      <Link href="/results/impact" className="btn btn-primary self-end">Next: Impact estimate</Link>
    </main>
  );
}
