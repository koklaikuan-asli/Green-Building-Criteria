import Link from 'next/link';
import { drafts } from '@/lib/mockData';
import { BoltIcon, DropIcon, LayersIcon, SunIcon } from '@/components/Icons';

const pillarCards = [
  { Icon: SunIcon, name: 'Passive architecture', text: 'Orientation, cross-ventilation, shading, roof insulation and daylight.', count: 5 },
  { Icon: BoltIcon, name: 'Energy efficiency', text: 'Lighting, fans and air-conditioning, controls, solar PV and envelope heat gain.', count: 5 },
  { Icon: DropIcon, name: 'Water efficiency', text: 'Efficient fittings, rainwater harvesting, sub-metering and irrigation.', count: 4 },
  { Icon: LayersIcon, name: 'Sustainable materials', text: 'IBS, recycled content, low-VOC finishes, eco-labels and site waste.', count: 5 },
];

export default function HomePage() {
  return (
    <main className="wrap" style={{ gap: 40 }}>
      <section className="card hero row between items-end gap-24">
        <div className="stack gap-16" style={{ flex: '1 1 520px', minWidth: 0 }}>
          <span className="pill pill-green" style={{ alignSelf: 'flex-start', whiteSpace: 'normal' }}>Indicative pre-screening · not a GBI or GreenRE rating</span>
          <h1 className="hero-title">Check a housing project against green-building criteria</h1>
          <p className="lead" style={{ fontSize: 17 }}>
            Score the design on four pillars, then see estimated household bill savings and carbon avoided. It takes about
            15 minutes, and your answers stay in this browser.
          </p>
        </div>
        <div className="row gap-12">
          <Link href="/assess/project" className="btn btn-primary">Start new assessment</Link>
          <button type="button" className="btn btn-secondary">Import JSON file</button>
        </div>
      </section>

      <section className="stack gap-16">
        <div className="row between gap-8" style={{ alignItems: 'baseline' }}>
          <h2 className="section-title">Your draft assessments</h2>
          <span className="small">Saved in this browser only · sample data</span>
        </div>
        <div className="card table-box" style={{ padding: 0 }}>
          <table className="data" style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ paddingLeft: 20 }}>Project</th>
                <th>Agency</th>
                <th>Units</th>
                <th>Progress</th>
                <th>Last edited</th>
                <th><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.name}>
                  <td style={{ paddingLeft: 20, fontWeight: 600 }}>{d.name}</td>
                  <td className="muted">{d.agency}</td>
                  <td className="muted">{d.units}</td>
                  <td>
                    <div className="row items-center gap-12" style={{ flexWrap: 'nowrap' }}>
                      <div className="bar" style={{ width: 120 }}><span style={{ width: `${d.pct}%` }} /></div>
                      <span style={{ fontSize: 14 }}>{d.progress}</span>
                    </div>
                  </td>
                  <td className="muted">{d.edited}</td>
                  <td style={{ textAlign: 'right' }}><Link href={d.href} className="link-btn">{d.action}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack gap-16">
        <h2 className="section-title">What gets assessed</h2>
        <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          {pillarCards.map(({ Icon, name, text, count }) => (
            <div key={name} className="card stack gap-8">
              <Icon />
              <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>{name}</h3>
              <p className="text">{text}</p>
              <span className="small">{count} criteria</span>
            </div>
          ))}
        </div>
      </section>

      <p className="small" style={{ margin: 0 }}>
        GACC gives an indicative pre-screen only. It is not a GBI Malaysia or GreenRE certification.{' '}
        <Link href="/methodology">How scores and estimates are worked out</Link>
      </p>
    </main>
  );
}
