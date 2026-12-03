import Stepper from '@/components/Stepper';
import Notice from '@/components/Notice';
import ConfirmDialog from '@/components/ConfirmDialog';
import SaveStatus, { type SaveState } from '@/components/SaveStatus';
import { LockIcon } from '@/components/Icons';
import { Button, ButtonLink, Callout, Card, FormField, fieldProps } from '@/components/ui';
import { malaysianStates, sampleAssessment } from '@/lib/mockData';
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


export default async function ProjectDetailsPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('project', (await searchParams).state);
  const invalid = state === 'validation';
  const err = (id: FieldId) => (invalid ? errors[id] : null);
  const leaving = state === 'leave-unsaved';
  const save: SaveState = state === 'saving' ? 'saving' : state === 'save-failed' || leaving ? 'failed' : 'saved';
  // Cancel discards a draft that is still new; once saving fails, leaving asks first (issue #5).
  const cancelHref = save === 'failed' ? '/assess/project?state=leave-unsaved' : '/assess/project?state=discard-new';

  return (
    <main className="wrap">
      <Stepper assessment={sampleAssessment} current={1} />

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
            <Button small>Try again</Button>
            <Button small>Export JSON</Button>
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
        <Card as="form" className="form-card form-grid" noValidate>
          <FormField id="pname" label="Project name" error={err('pname')} full>
            <input type="text" placeholder="e.g. Residensi Block A" required {...fieldProps('pname', err('pname'))} />
          </FormField>
          <FormField id="agency" label="Agency" error={err('agency')}>
            <select defaultValue="" required {...fieldProps('agency', err('agency'))}>
              <option value="" disabled>Choose an agency</option>
              <option>KPKT GLC</option><option>PR1MA</option><option>SPNB</option><option>Other</option>
            </select>
          </FormField>
          <FormField id="state" label="State">
            <select id="state" defaultValue={invalid ? 'Selangor' : ''} required>
              <option value="" disabled>Choose a state</option>
              {malaysianStates.map((s) => <option key={s}>{s}</option>)}
            </select>
          </FormField>
          <FormField id="units" label="Number of units" error={err('units')}>
            <input
              type="number" min={1} max={20000} step={1} placeholder="e.g. 480" required
              defaultValue={invalid ? '0' : undefined} {...fieldProps('units', err('units'))}
            />
          </FormField>
          <FormField id="utype" label="Main unit type" error={err('utype')}>
            <select defaultValue="" required {...fieldProps('utype', err('utype'))}>
              <option value="" disabled>Choose a unit type</option>
              <option>Apartment / flat</option><option>Terrace house</option><option>Townhouse</option>
            </select>
          </FormField>
          <FormField id="area" label="Typical floor area (m²)" error={err('area')}>
            <input
              type="number" min={20} max={300} placeholder="e.g. 85" required
              defaultValue={invalid ? '850' : undefined} {...fieldProps('area', err('area'))}
            />
          </FormField>
          <FormField id="hh" label="Average household size">
            <input id="hh" type="number" min={1} max={15} step={0.1} placeholder="e.g. 4" />
          </FormField>
          <FormField id="stage" label="Development stage">
            <select id="stage" defaultValue="">
              <option value="" disabled>Choose a stage</option>
              <option>Planning</option><option>Design</option><option>Tender</option><option>Construction</option>
            </select>
          </FormField>
          <p className="small full field">Project name, agency, state, number of units, unit type and floor area are required.</p>
          <div className="form-actions">
            <ButtonLink href={cancelHref}>Cancel</ButtonLink>
            <ButtonLink href={invalid ? '/assess/project?state=validation' : '/assess/passive'} variant="primary">
              Next: Passive architecture
            </ButtonLink>
          </div>
        </Card>

        <aside className="split-side">
          <Card className="stack gap-12">
            <h2 className="subheading">Why we ask</h2>
            <ul className="text list stack gap-8">
              <li><strong>State</strong> sets the electricity tariff and grid emission factor.</li>
              <li><strong>Unit type and floor area</strong> set the baseline household energy and water use.</li>
              <li><strong>Number of units</strong> scales results to the whole project.</li>
            </ul>
          </Card>
          <Callout icon={<LockIcon />}>
            <p className="text">Saved automatically in this browser. Nothing is sent to a server.</p>
          </Callout>
        </aside>
      </div>

      {state === 'discard-new' && (
        <ConfirmDialog
          title="Discard this new assessment?"
          closeHref="/assess/project"
          actions={<>
            <ButtonLink href="/assess/project" data-autofocus>Keep editing</ButtonLink>
            <ButtonLink href="/">Keep as a draft</ButtonLink>
            <ButtonLink href="/" variant="danger">Discard</ButtonLink>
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
            <ButtonLink href="/assess/project?state=save-failed" data-autofocus>Stay on this page</ButtonLink>
            <Button>Export JSON</Button>
            <ButtonLink href="/" variant="danger">Leave and lose changes</ButtonLink>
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
