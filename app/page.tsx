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
    <main className="wrap page-roomy">
      <section className="card hero row between items-end gap-24">
        <div className="hero-body stack gap-16">
          <span className="pill pill-green pill-wrap self-start">Indicative pre-screening · not a GBI or GreenRE rating</span>
          <h1 className="hero-title">Check a housing project against green-building criteria</h1>
          <p className="lead lead-lg">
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
        <div className="row between items-baseline gap-8">
          <h2 className="section-title">Your draft assessments</h2>
          <span className="small">Saved in this browser only · sample data</span>
        </div>
        <div className="card card-flush table-box">
          <table className="data data-lg">
            <thead>
              <tr>
                <th>Project</th>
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
                  <td className="fw-semibold">{d.name}</td>
                  <td className="muted">{d.agency}</td>
                  <td className="muted">{d.units}</td>
                  <td>
                    <div className="row flex-nowrap items-center gap-12">
                      <div className="bar bar-fixed"><span style={{ width: `${d.pct}%` }} /></div>
                      <span className="fs-md">{d.progress}</span>
                    </div>
                  </td>
                  <td className="muted">{d.edited}</td>
                  <td className="text-right"><Link href={d.href} className="link-btn">{d.action}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="stack gap-16">
        <h2 className="section-title">What gets assessed</h2>
        <div className="grid-cards">
          {pillarCards.map(({ Icon, name, text, count }) => (
            <div key={name} className="card stack gap-8">
              <Icon />
              <h3 className="card-title">{name}</h3>
              <p className="text">{text}</p>
              <span className="small">{count} criteria</span>
            </div>
          ))}
        </div>
      </section>

      <p className="small">
        GACC gives an indicative pre-screen only. It is not a GBI Malaysia or GreenRE certification.{' '}
        <Link href="/methodology">How scores and estimates are worked out</Link>
      </p>
    </main>
  );
}
