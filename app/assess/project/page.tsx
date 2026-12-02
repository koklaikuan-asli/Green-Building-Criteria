import Link from 'next/link';
import Stepper from '@/components/Stepper';
import Notice from '@/components/Notice';
import ConfirmDialog from '@/components/ConfirmDialog';
import SaveStatus, { type SaveState } from '@/components/SaveStatus';
import { LockIcon } from '@/components/Icons';
import { malaysianStates } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';

// Sample errors for the "validation" state. Each says what is wrong and how to fix it.
const errors = {
  pname: 'Enter a project name',
  agency: 'Choose the agency running the project',
  units: 'Enter a whole number of units from 1 to 20,000',
  utype: 'Choose the main unit type',
  area: 'Enter a floor area from 20 to 300 m²',
} as const;
type FieldId = keyof typeof errors;

function fieldProps(id: FieldId, invalid: boolean) {
  return invalid ? { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` } : {};
}

function FieldError({ id, show }: { id: FieldId; show: boolean }) {
  return show ? <p id={`${id}-error`} className="field-error">{errors[id]}</p> : null;
}

export default async function ProjectDetailsPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('project', (await searchParams).state);
  const invalid = state === 'validation';
  const leaving = state === 'leave-unsaved';
  const save: SaveState = state === 'saving' ? 'saving' : state === 'save-failed' || leaving ? 'failed' : 'saved';
  // Cancel discards a draft that is still new; once saving fails, leaving asks first (issue #5).
  const cancelHref = save === 'failed' ? '/assess/project?state=leave-unsaved' : '/assess/project?state=discard-new';

  return (
    <main className="wrap">
      <Stepper current={1} />

      <div className="row between items-end gap-12">
        <div className="stack gap-8">
          <span className="eyebrow">Step 1 of 6</span>
          <h1 className="title">Project details</h1>
          <p className="lead">These details set the tariffs, emission factors and household baselines used in the impact estimate.</p>
        </div>
        <SaveStatus state={save} />
      </div>

      {save === 'failed' && (
        <Notice
          tone="error"
          title="Your latest changes aren’t saved"
          actions={<>
            <button type="button" className="btn btn-secondary btn-sm">Try again</button>
            <button type="button" className="btn btn-secondary btn-sm">Export JSON</button>
          </>}
        >
          <p>
            Browser storage is full or blocked. Keep this tab open and export a JSON file so you don’t lose your work, then
            free up space by deleting old drafts on the Assessments page.
          </p>
        </Notice>
      )}

      {invalid && (
        <Notice tone="error" title="5 details need fixing before you go on">
          <ul className="link-list">
            <li><a href="#pname">{errors.pname}</a></li>
            <li><a href="#agency">{errors.agency}</a></li>
            <li><a href="#units">{errors.units}</a></li>
            <li><a href="#utype">{errors.utype}</a></li>
            <li><a href="#area">{errors.area}</a></li>
          </ul>
        </Notice>
      )}

      <div className="split">
        <form className="card form-card form-grid" noValidate>
          <div className="field full">
            <label htmlFor="pname">Project name</label>
            <input id="pname" type="text" placeholder="e.g. Residensi Block A" required {...fieldProps('pname', invalid)} />
            <FieldError id="pname" show={invalid} />
          </div>
          <div className="field">
            <label htmlFor="agency">Agency</label>
            <select id="agency" defaultValue="" required {...fieldProps('agency', invalid)}>
              <option value="" disabled>Choose an agency</option>
              <option>KPKT GLC</option><option>PR1MA</option><option>SPNB</option><option>Other</option>
            </select>
            <FieldError id="agency" show={invalid} />
          </div>
          <div className="field">
            <label htmlFor="state">State</label>
            <select id="state" defaultValue={invalid ? 'Selangor' : ''} required>
              <option value="" disabled>Choose a state</option>
              {malaysianStates.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="units">Number of units</label>
            <input
              id="units" type="number" min={1} max={20000} step={1} placeholder="e.g. 480" required
              defaultValue={invalid ? '0' : undefined} {...fieldProps('units', invalid)}
            />
            <FieldError id="units" show={invalid} />
          </div>
          <div className="field">
            <label htmlFor="utype">Main unit type</label>
            <select id="utype" defaultValue="" required {...fieldProps('utype', invalid)}>
              <option value="" disabled>Choose a unit type</option>
              <option>Apartment / flat</option><option>Terrace house</option><option>Townhouse</option>
            </select>
            <FieldError id="utype" show={invalid} />
          </div>
          <div className="field">
            <label htmlFor="area">Typical floor area (m²)</label>
            <input
              id="area" type="number" min={20} max={300} placeholder="e.g. 85" required
              defaultValue={invalid ? '850' : undefined} {...fieldProps('area', invalid)}
            />
            <FieldError id="area" show={invalid} />
          </div>
          <div className="field">
            <label htmlFor="hh">Average household size</label>
            <input id="hh" type="number" min={1} max={15} step={0.1} placeholder="e.g. 4" />
          </div>
          <div className="field">
            <label htmlFor="stage">Development stage</label>
            <select id="stage" defaultValue="">
              <option value="" disabled>Choose a stage</option>
              <option>Planning</option><option>Design</option><option>Tender</option><option>Construction</option>
            </select>
          </div>
          <p className="small full field">Project name, agency, state, number of units, unit type and floor area are required.</p>
          <div className="form-actions">
            <Link href={cancelHref} className="btn btn-secondary">Cancel</Link>
            <Link href={invalid ? '/assess/project?state=validation' : '/assess/passive'} className="btn btn-primary">
              Next: Passive architecture
            </Link>
          </div>
        </form>

        <aside className="split-side">
          <div className="card stack gap-12">
            <h2 className="subheading">Why we ask</h2>
            <ul className="text list stack gap-8">
              <li><strong>State</strong> sets the electricity tariff and grid emission factor.</li>
              <li><strong>Unit type and floor area</strong> set the baseline household energy and water use.</li>
              <li><strong>Number of units</strong> scales results to the whole project.</li>
            </ul>
          </div>
          <div className="tint tint-row">
            <LockIcon />
            <p className="text">Saved automatically in this browser. Nothing is sent to a server.</p>
          </div>
        </aside>
      </div>

      {state === 'discard-new' && (
        <ConfirmDialog
          title="Discard this new assessment?"
          closeHref="/assess/project"
          actions={<>
            <Link href="/assess/project" className="btn btn-secondary" data-autofocus>Keep editing</Link>
            <Link href="/" className="btn btn-secondary">Keep as a draft</Link>
            <Link href="/" className="btn btn-danger">Discard</Link>
          </>}
        >
          <p className="text">
            Discarding removes it from this browser, with the details you’ve entered. This can’t be undone.
          </p>
          <p className="text">To finish it later instead, keep it as a draft. It stays on the Assessments page.</p>
        </ConfirmDialog>
      )}

      {leaving && (
        <ConfirmDialog
          title="Leave without saving your latest changes?"
          closeHref="/assess/project?state=save-failed"
          actions={<>
            <Link href="/assess/project?state=save-failed" className="btn btn-secondary" data-autofocus>Stay on this page</Link>
            <button type="button" className="btn btn-secondary">Export JSON</button>
            <Link href="/" className="btn btn-danger">Leave and lose changes</Link>
          </>}
        >
          <p className="text">
            Browser storage is full or blocked, so the changes you made since 10:42 aren’t saved. If you leave this page,
            they’re lost.
          </p>
          <p className="text">Export a JSON file first to keep them. You can import it again once there’s space.</p>
        </ConfirmDialog>
      )}
    </main>
  );
}
