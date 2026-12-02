import Link from 'next/link';
import Stepper from '@/components/Stepper';
import { LockIcon } from '@/components/Icons';
import { malaysianStates } from '@/lib/mockData';

export default function ProjectDetailsPage() {
  return (
    <main className="wrap">
      <Stepper current={1} />

      <div className="stack gap-8">
        <span className="eyebrow">Step 1 of 6</span>
        <h1 className="title">Project details</h1>
        <p className="lead">These details set the tariffs, emission factors and household baselines used in the impact estimate.</p>
      </div>

      <div className="split">
        <form className="card split-main form-grid" style={{ padding: 32, display: 'grid' }}>
          <div className="field full">
            <label htmlFor="pname">Project name</label>
            <input id="pname" type="text" placeholder="e.g. Residensi Block A" />
          </div>
          <div className="field">
            <label htmlFor="agency">Agency</label>
            <select id="agency" defaultValue="">
              <option value="" disabled>Choose an agency</option>
              <option>KPKT GLC</option><option>PR1MA</option><option>SPNB</option><option>Other</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="state">State</label>
            <select id="state" defaultValue="">
              <option value="" disabled>Choose a state</option>
              {malaysianStates.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="units">Number of units</label>
            <input id="units" type="number" min={1} placeholder="e.g. 480" />
          </div>
          <div className="field">
            <label htmlFor="utype">Main unit type</label>
            <select id="utype" defaultValue="">
              <option value="" disabled>Choose a unit type</option>
              <option>Apartment / flat</option><option>Terrace house</option><option>Townhouse</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="area">Typical floor area (m²)</label>
            <input id="area" type="number" min={1} placeholder="e.g. 85" />
          </div>
          <div className="field">
            <label htmlFor="hh">Average household size</label>
            <input id="hh" type="number" min={1} step={0.1} placeholder="e.g. 4" />
          </div>
          <div className="field">
            <label htmlFor="stage">Development stage</label>
            <select id="stage" defaultValue="">
              <option value="" disabled>Choose a stage</option>
              <option>Planning</option><option>Design</option><option>Tender</option><option>Construction</option>
            </select>
          </div>
          <div className="row between gap-12" style={{ gridColumn: '1 / -1', paddingTop: 16, borderTop: '1px solid var(--line-soft)' }}>
            <Link href="/" className="btn btn-secondary">Cancel</Link>
            <Link href="/assess/passive" className="btn btn-primary">Next: Passive architecture</Link>
          </div>
        </form>

        <aside className="split-side">
          <div className="card stack gap-12">
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Why we ask</h2>
            <ul className="text stack gap-8" style={{ margin: 0, paddingLeft: 18 }}>
              <li><strong style={{ color: 'var(--ink)' }}>State</strong> sets the electricity tariff and grid emission factor.</li>
              <li><strong style={{ color: 'var(--ink)' }}>Unit type and floor area</strong> set the baseline household energy and water use.</li>
              <li><strong style={{ color: 'var(--ink)' }}>Number of units</strong> scales results to the whole project.</li>
            </ul>
          </div>
          <div className="tint row gap-12" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
            <LockIcon />
            <p className="text" style={{ color: 'var(--green-dark)' }}>Saved automatically in this browser. Nothing is sent to a server.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
