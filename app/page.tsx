import Link from 'next/link';
import { currentCriteriaSet } from '@/config/criteria';
import type { PillarId } from '@/lib/schema';
import { drafts } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';
import { BoltIcon, DropIcon, FileIcon, LayersIcon, SunIcon } from '@/components/Icons';
import BrowserOnlyNote from '@/components/BrowserOnlyNote';
import Notice from '@/components/Notice';

const pillarCardStyle: Record<PillarId, { Icon: typeof SunIcon; text: string }> = {
  passive: { Icon: SunIcon, text: 'Orientation, cross-ventilation, shading, roof insulation and daylight.' },
  energy: { Icon: BoltIcon, text: 'Lighting, fans and air-conditioning, controls, solar PV and envelope heat gain.' },
  water: { Icon: DropIcon, text: 'Efficient fittings, rainwater harvesting, sub-metering and irrigation.' },
  materials: { Icon: LayersIcon, text: 'IBS, recycled content, low-VOC finishes, eco-labels and site waste.' },
};

const pillarCards = currentCriteriaSet.pillars.map((p) => ({
  ...pillarCardStyle[p.id],
  name: p.name,
  count: currentCriteriaSet.criteria.filter((c) => c.pillar === p.id).length,
}));

type DraftRow = (typeof drafts)[number] & { problem?: 'old-version' | 'unreadable' };

const problemDrafts: DraftRow[] = [
  drafts[0],
  { ...drafts[1], problem: 'old-version' },
  { name: 'Unnamed draft', agency: '–', units: 0, pct: 0, progress: '–', edited: '20 Nov 2026', action: '', href: '', problem: 'unreadable' },
];

const importedDraft: DraftRow = {
  name: 'Sample: Flat Desa Indah', agency: 'KPKT GLC', units: 300, pct: 100, progress: 'Complete', edited: 'Just now', action: 'View results', href: '/results',
};

function ImportNotice({ state }: { state: string }) {
  const tryAgain = <button type="button" className="btn btn-secondary btn-sm">Choose another file</button>;
  switch (state) {
    case 'import-success':
      return (
        <Notice tone="success" title="Imported “Sample: Flat Desa Indah”">
          <p>It’s now at the top of your drafts and saved in this browser.</p>
        </Notice>
      );
    case 'import-wrong-type':
      return (
        <Notice tone="error" title="“site-photos.zip” isn’t an assessment file" actions={tryAgain}>
          <p>
            GACC can only import the .json files it exports. Choose a file that ends in .json, or open the draft on the
            device where it was made and export it again.
          </p>
        </Notice>
      );
    case 'import-invalid':
      return (
        <Notice tone="error" title="“residensi-a.json” couldn’t be imported" actions={tryAgain}>
          <p>
            The file isn’t a complete GACC assessment, so nothing was imported. It may have been edited by hand or only
            partly saved. We found 3 problems:
          </p>
          <ul>
            <li>Project details: number of units is missing</li>
            <li>EE-02: the answer “6-star” is not one of the options</li>
            <li>The criteria set version is missing</li>
          </ul>
          <p>Ask the person who sent it to export it again from GACC.</p>
        </Notice>
      );
    case 'import-old-version':
      return (
        <Notice
          tone="warning"
          title="“taman-harmoni.json” was made with an older criteria set (2025.2)"
          actions={<>
            <button type="button" className="btn btn-primary btn-sm">Import and update to 2026.1</button>
            <button type="button" className="btn btn-secondary btn-sm">Cancel</button>
          </>}
        >
          <p>
            Importing updates it to the current criteria set, 2026.1. Answers to unchanged criteria are kept. 2 criteria
            changed and 1 is new, so those will show as not answered and the score may change. The file itself is not
            changed.
          </p>
        </Notice>
      );
    default:
      return null;
  }
}

function StorageNotice({ state }: { state: string }) {
  if (state === 'storage-blocked') {
    return (
      <Notice tone="error" title="This browser is blocking storage, so drafts can’t be saved">
        <p>
          This usually happens in a private or incognito window, or when site data is turned off in the browser settings.
          You can still fill in an assessment, but it will be lost when you close this tab. Open GACC in a normal window,
          or export a JSON file before you close the tab.
        </p>
      </Notice>
    );
  }
  if (state === 'storage-full') {
    return (
      <Notice tone="error" title="Browser storage is full, so new changes can’t be saved">
        <p>
          Export the drafts you no longer work on as JSON files, then delete them here to make room. Changes made since
          storage filled up are not saved yet.
        </p>
      </Notice>
    );
  }
  return null;
}

function DraftsTable({ rows }: { rows: DraftRow[] }) {
  return (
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
          {rows.map((d) => (
            <tr key={d.name}>
              <td className="fw-semibold">
                <div className="stack gap-4">
                  <span>{d.name}</span>
                  {d.problem === 'old-version' && <span className="pill pill-amber self-start">Older criteria set (2025.2)</span>}
                  {d.problem === 'unreadable' && <span className="pill pill-red self-start">Can’t be read</span>}
                </div>
              </td>
              <td className="muted">{d.agency}</td>
              <td className="muted">{d.units || '–'}</td>
              <td>
                {d.problem === 'unreadable' ? (
                  <span className="fs-md muted">Saved data is damaged</span>
                ) : (
                  <div className="row flex-nowrap items-center gap-12">
                    <div className="bar bar-fixed"><span style={{ width: `${d.pct}%` }} /></div>
                    <span className="fs-md">{d.progress}</span>
                  </div>
                )}
              </td>
              <td className="muted">{d.edited}</td>
              <td className="text-right">
                {d.problem === 'unreadable' && <button type="button" className="link-btn">Delete</button>}
                {d.problem === 'old-version' && <Link href="/assess/review" className="link-btn">Update and open</Link>}
                {!d.problem && <Link href={d.href} className="link-btn">{d.action}</Link>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('home', (await searchParams).state);
  const rows: DraftRow[] =
    state === 'draft-problems' ? problemDrafts : state === 'import-success' ? [importedDraft, ...drafts] : drafts;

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

      <StorageNotice state={state} />
      <ImportNotice state={state} />

      <section className="stack gap-16">
        <div className="row between items-baseline gap-8">
          <h2 className="section-title">Your draft assessments</h2>
          <span className="small">Saved in this browser only · sample data</span>
        </div>

        {state === 'draft-problems' && (
          <Notice tone="warning" title="2 drafts need attention">
            <p>
              “Sample: Taman Harmoni Phase 2” was made with an older criteria set. Open it to update it; changed criteria
              will need answering again. One draft can’t be read because its saved data is damaged. Delete it, then import
              a JSON copy if you exported one.
            </p>
          </Notice>
        )}

        {state === 'empty' ? (
          <div className="card empty-state">
            <FileIcon />
            <h3 className="card-title">No draft assessments yet</h3>
            <p className="text">
              Start a new assessment, or import a JSON file exported from GACC. If you had drafts before, they may have been
              removed when browser data was cleared.
            </p>
            <div className="row gap-12">
              <Link href="/assess/project" className="btn btn-primary">Start new assessment</Link>
              <button type="button" className="btn btn-secondary">Import JSON file</button>
            </div>
          </div>
        ) : (
          <DraftsTable rows={rows} />
        )}

        <BrowserOnlyNote />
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
