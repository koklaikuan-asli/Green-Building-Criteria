import Link from 'next/link';
import ResultsHeader from '@/components/ResultsHeader';
import { gains, pillarResults } from '@/lib/mockData';

const overall = 57;

export default function ResultsPage() {
  return (
    <main className="wrap" style={{ gap: 24 }}>
      <ResultsHeader active="scorecard" />

      <div className="row gap-24" style={{ alignItems: 'stretch' }}>
        <section className="card card-lg stack gap-16" style={{ flex: '1 1 340px' }}>
          <span className="eyebrow">Overall score</span>
          <div className="row gap-12" style={{ alignItems: 'baseline' }}>
            <span className="big" style={{ fontSize: 72 }}>{overall}%</span>
            <span className="pill pill-amber" style={{ fontSize: 15, padding: '6px 12px' }}>Emerging</span>
          </div>
          <div className="stack" style={{ gap: 6 }}>
            <div className="band-scale">
              <div /><div /><div /><div />
              <span className="band-marker" style={{ left: `${overall}%` }} />
            </div>
            <div className="band-labels"><span>Not ready</span><span>Emerging</span><span>Good</span><span>Strong</span></div>
          </div>
          <p className="text">Weighted across the four pillars (draft weights, 25% each). 4 of 19 criteria were not answered and scored 0.</p>
          <p className="small" style={{ margin: 0, paddingTop: 12, borderTop: '1px solid var(--line-soft)' }}>
            Indicative pre-screening only. This is not a GBI Malaysia or GreenRE rating.
          </p>
        </section>

        <section className="card card-lg stack" style={{ flex: '999 1 520px', minWidth: 0, gap: 18 }}>
          <h2 className="card-title">Score by pillar</h2>
          {pillarResults.map((p) => (
            <div key={p.key} className="stack gap-8">
              <div className="row between gap-12" style={{ fontSize: 15 }}>
                <span style={{ fontWeight: 600 }}>{p.name}</span>
                <span className="muted">{p.points} · <strong style={{ color: 'var(--ink)' }}>{p.pct}%</strong></span>
              </div>
              <div className="bar bar-lg"><span style={{ width: `${p.pct}%` }} /></div>
            </div>
          ))}
        </section>
      </div>

      <section className="card card-lg stack gap-16">
        <div className="row between gap-8" style={{ alignItems: 'baseline' }}>
          <h2 className="card-title">Where to gain points</h2>
          <span className="small">Sorted by gain to the overall score</span>
        </div>
        <div className="table-box">
          <table className="data" style={{ minWidth: 680 }}>
            <thead>
              <tr>
                <th style={{ paddingLeft: 0 }}>Criterion</th>
                <th>Pillar</th>
                <th>Now</th>
                <th className="num">Overall gain if maxed</th>
              </tr>
            </thead>
            <tbody>
              {gains.map((g) => (
                <tr key={g.id}>
                  <td style={{ paddingLeft: 0 }}><strong>{g.id}</strong> {g.title}</td>
                  <td className="muted">{g.pillar}</td>
                  <td className="muted">{g.now}</td>
                  <td className="num" style={{ fontWeight: 700, color: 'var(--green)' }}>{g.gain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" style={{ alignSelf: 'flex-start' }}>Show all 19 criteria</button>
      </section>

      <Link href="/results/impact" className="btn btn-primary" style={{ alignSelf: 'flex-end' }}>Next: Impact estimate</Link>
    </main>
  );
}
