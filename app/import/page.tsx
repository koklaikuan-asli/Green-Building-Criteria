import type { Metadata } from 'next';
import Link from 'next/link';
import { currentCriteriaSet } from '@/config/criteria';
import { FileIcon, LockIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import { pickState, type SearchParams } from '@/lib/mockStates';

export const metadata: Metadata = {
  title: 'Import JSON file · GreenAfford Criteria Checker (mockup)',
};

const current = currentCriteriaSet.version;
const totalCriteria = currentCriteriaSet.criteria.length;

// Steps of the import flow (issue #5): choose a file, check it, confirm.
const steps = ['Choose file', 'Check and import'];

function ImportSteps({ at }: { at: number }) {
  return (
    <ol className="list-plain row gap-8 small" aria-label="Import steps">
      {steps.map((s, i) => (
        <li key={s} aria-current={i === at ? 'step' : undefined} className={i === at ? 'fw-semibold ink' : undefined}>
          {i + 1} · {s}{i < steps.length - 1 && <span aria-hidden="true"> →</span>}
        </li>
      ))}
    </ol>
  );
}

function FilePicker({ invalid }: { invalid: boolean }) {
  return (
    <div className={invalid ? 'dropzone dropzone-error' : 'dropzone'}>
      <FileIcon />
      <label htmlFor="import-file">Choose a GACC assessment file (.json)</label>
      <input
        id="import-file" type="file" accept=".json,application/json"
        aria-describedby={invalid ? 'import-error import-file-hint' : 'import-file-hint'} {...(invalid ? { 'aria-invalid': true as const } : {})}
      />
      <p id="import-file-hint" className="small">
        Only files exported from GACC can be imported.
      </p>
    </div>
  );
}

interface SampleFile {
  file: string;
  name: string;
  agency: string;
  state: string;
  units: number;
  answered: string;
  /** Criteria set the file was made with. */
  version: string;
  exported: string;
}

// Mockup only: the files each state previews.
const files: Record<'new' | 'older' | 'saved', SampleFile> = {
  new: { file: 'flat-desa-indah.json', name: 'Sample: Flat Desa Indah', agency: 'KPKT GLC', state: 'Selangor', units: 300, answered: `${totalCriteria} of ${totalCriteria}`, version: current, exported: '30 Nov 2026' },
  older: { file: 'taman-harmoni.json', name: 'Sample: Taman Harmoni Phase 2', agency: 'SPNB', state: 'Perak', units: 220, answered: '17 of 17', version: '2025.2', exported: '3 Oct 2026' },
  saved: { file: 'residensi-block-a.json', name: 'Sample: Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, answered: `11 of ${totalCriteria}`, version: current, exported: '28 Nov 2026' },
};

/** What the file contains, so the user can check it's the right one before importing. */
function Preview({ f }: { f: SampleFile }) {
  return (
    <section className="card card-lg stack gap-16" aria-labelledby="preview-title">
      <div className="stack gap-4">
        <span className="eyebrow">{f.file} · 14 KB</span>
        <h2 id="preview-title" className="card-title">{f.name}</h2>
      </div>
      <dl className="facts">
        <div><dt className="small">Agency</dt><dd>{f.agency}</dd></div>
        <div><dt className="small">State</dt><dd>{f.state}</dd></div>
        <div><dt className="small">Units</dt><dd>{f.units}</dd></div>
        <div><dt className="small">Criteria answered</dt><dd>{f.answered}</dd></div>
        <div>
          <dt className="small">Criteria set</dt>
          <dd>{f.version === current ? current : <span className="pill pill-amber">{f.version} (older)</span>}</dd>
        </div>
        <div><dt className="small">Exported</dt><dd>{f.exported}</dd></div>
      </dl>
      <p className="text">
        Importing adds this as a new draft in this browser. Your other drafts and the file itself are not changed.
      </p>
    </section>
  );
}

export default async function ImportPage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('import', (await searchParams).state);
  const choosing = state === 'default' || state === 'wrong-type' || state === 'invalid';
  const older = state === 'old-version';

  return (
    <main className="wrap page-tight">
      <div className="stack gap-8">
        <Link href="/" className="link-btn link-flush self-start">← Assessments</Link>
        <h1 className="title">Import JSON file</h1>
        <p className="lead">
          Open an assessment exported from GACC, on this device or someone else’s. The file is read in this browser and
          isn’t uploaded anywhere.
        </p>
        <ImportSteps at={choosing ? 0 : 1} />
      </div>

      {state === 'wrong-type' && (
        <Notice id="import-error" tone="error" title="“site-photos.zip” isn’t an assessment file">
          <p>
            GACC can only import the .json files it exports, so nothing was imported. Choose a file that ends in .json, or
            open the draft on the device where it was made and export it again.
          </p>
        </Notice>
      )}

      {state === 'invalid' && (
        <Notice id="import-error" tone="error" title="“residensi-a.json” couldn’t be imported">
          <p>
            The file isn’t a complete GACC assessment, so nothing was imported. It may have been edited by hand or only
            partly saved. We found 3 problems:
          </p>
          <ul>
            <li>Project details: number of units is missing</li>
            <li>EE-02: the answer “6-star” is not one of the options</li>
            <li>The criteria set version is missing</li>
          </ul>
          <p>Ask the person who sent it to export it again from GACC, then choose the new file.</p>
        </Notice>
      )}

      {choosing ? (
        <>
          <FilePicker invalid={state !== 'default'} />
          <div className="page-actions">
            <Link href="/" className="btn btn-secondary">Cancel</Link>
            {/* Mockup only: shows the next step. In the app, choosing a file checks it straight away. */}
            <Link href="/import?state=preview" className="btn btn-primary">See sample preview</Link>
          </div>
        </>
      ) : (
        <>
          {older && (
            <Notice tone="warning" title="This file was made with an older criteria set (2025.2)">
              <p>
                Importing updates it to the current set, {current}. Answers to unchanged criteria are kept. 2 criteria
                changed and 2 are new, so those will show as not answered and the score may change. The file itself is not
                changed.
              </p>
            </Notice>
          )}

          {state === 'already-saved' && (
            <Notice tone="warning" title="This assessment is already saved in this browser">
              <p>
                “Sample: Residensi Block A” was last edited here on 1 Dec 2026. The file was exported on 28 Nov 2026, so
                it may be older than your copy. Import it as a separate copy to keep both. Replacing your copy overwrites
                the answers saved here with the ones in the file.
              </p>
            </Notice>
          )}

          <Preview f={older ? files.older : state === 'already-saved' ? files.saved : files.new} />

          <div className="page-actions">
            <Link href="/import" className="btn btn-secondary">Choose another file</Link>
            <div className="row gap-12">
              {state === 'already-saved' ? (
                <>
                  <Link href="/?state=import-success" className="btn btn-secondary">Replace my copy</Link>
                  <Link href="/?state=import-success" className="btn btn-primary">Import as a copy</Link>
                </>
              ) : (
                <Link href="/?state=import-success" className="btn btn-primary">
                  {older ? `Import and update to ${current}` : 'Import draft'}
                </Link>
              )}
            </div>
          </div>
        </>
      )}

      <div className="tint tint-row">
        <LockIcon />
        <p className="text">
          Imported drafts are saved only in this browser, like the ones you start here.{' '}
          <Link href="/your-data">How your data is kept</Link>
        </p>
      </div>
    </main>
  );
}
