import Link from 'next/link';
import { currentCriteriaSet } from '@/config/criteria';
import type { PillarId } from '@/lib/schema';
import { drafts } from '@/lib/mockData';
import { pickState, type SearchParams } from '@/lib/mockStates';
import { BoltIcon, DropIcon, FileIcon, LayersIcon, SunIcon } from '@/components/Icons';
import BrowserOnlyNote from '@/components/BrowserOnlyNote';
import Notice from '@/components/Notice';
import TableScroll from '@/components/TableScroll';
import ConfirmDialog from '@/components/ConfirmDialog';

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

// The import steps and their errors are on /import (issue #5). Home shows only the result.
function ImportNotice({ state }: { state: string }) {
  if (state !== 'import-success') return null;
  return (
    <Notice tone="success" title="Imported “Sample: Flat Desa Indah”">
      <p>It’s now at the top of your drafts and saved in this browser.</p>
    </Notice>
  );
}

function DeleteDialogs({ state }: { state: string }) {
  if (state === 'delete-draft') {
    return (
      <ConfirmDialog
        title={`Delete “${drafts[0].name}”?`}
        closeHref="/"
        actions={<>
          <Link href="/" className="btn btn-secondary" data-autofocus>Cancel</Link>
          <button type="button" className="btn btn-secondary">Export JSON first</button>
          <Link href="/" className="btn btn-danger">Delete draft</Link>
        </>}
      >
        <p className="text">
          This removes the draft and all its answers from this browser. It can’t be undone, and GACC keeps no other copy.
        </p>
        <p className="text">If you might need it again, export a JSON file first.</p>
      </ConfirmDialog>
    );
  }
  if (state === 'delete-unreadable') {
    return (
      <ConfirmDialog
        title="Delete the draft that can’t be read?"
        closeHref="/?state=draft-problems"
        actions={<>
          <Link href="/?state=draft-problems" className="btn btn-secondary" data-autofocus>Cancel</Link>
          <Link href="/?state=draft-problems" className="btn btn-danger">Delete draft</Link>
        </>}
      >
        <p className="text">
          Its saved data is damaged, so it can’t be opened or exported. Deleting it can’t be undone.
        </p>
        <p className="text">If you exported this assessment before, you can import that JSON file afterwards.</p>
      </ConfirmDialog>
    );
  }
  return null;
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

function DraftProblem({ d }: { d: DraftRow }) {
  if (d.problem === 'old-version') return <span className="pill pill-amber self-start">Older criteria set (2025.2)</span>;
  if (d.problem === 'unreadable') return <span className="pill pill-red self-start">Can’t be read</span>;
  return null;
}

function DraftProgress({ d }: { d: DraftRow }) {
  if (d.problem === 'unreadable') return <span className="fs-md muted">Saved data is damaged</span>;
  return (
    <div className="row flex-nowrap items-center gap-12">
      <div className="bar bar-fixed"><span style={{ width: `${d.pct}%` }} /></div>
      <span className="fs-md">{d.progress}</span>
    </div>
  );
}

function DraftAction({ d }: { d: DraftRow }) {
  if (d.problem === 'unreadable') {
    return <Link href="/?state=delete-unreadable" className="link-btn">Delete<span className="sr-only"> {d.name}</span></Link>;
  }
  return (
    <span className="text-nowrap">
      {d.problem === 'old-version'
        ? <Link href="/assess/review" className="link-btn">Update and open</Link>
        : <Link href={d.href} className="link-btn">{d.action}<span className="sr-only"> {d.name}</span></Link>}
      <Link href="/?state=delete-draft" className="link-btn">Delete<span className="sr-only"> {d.name}</span></Link>
    </span>
  );
}

/** A table on tablet and desktop, a list of cards on phones (issue #4). */
function DraftsTable({ rows }: { rows: DraftRow[] }) {
  return (
    <>
      <TableScroll label="Your draft assessments" className="card card-flush only-wide">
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
                    <DraftProblem d={d} />
                  </div>
                </td>
                <td className="muted">{d.agency}</td>
                <td className="muted">{d.units || '–'}</td>
                <td><DraftProgress d={d} /></td>
                <td className="muted">{d.edited}</td>
                <td className="text-right"><DraftAction d={d} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
      <ul className="card card-flush list-plain item-list only-narrow" aria-label="Your draft assessments">
        {rows.map((d) => (
          <li key={d.name}>
            <div className="item-head">
              <span className="item-title">{d.name}</span>
              <DraftAction d={d} />
            </div>
            <DraftProblem d={d} />
            <p className="item-meta">{d.problem === 'unreadable' ? `Edited ${d.edited}` : `${d.agency} · ${d.units} units · Edited ${d.edited}`}</p>
            <DraftProgress d={d} />
          </li>
        ))}
      </ul>
    </>
  );
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const state = pickState('home', (await searchParams).state);
  const rows: DraftRow[] =
    state === 'draft-problems' || state === 'delete-unreadable' ? problemDrafts : state === 'import-success' ? [importedDraft, ...drafts] : drafts;

  return (
    <main className="wrap page-roomy">
      <section className="card hero row between items-end gap-24">
        <div className="hero-body stack gap-16">
          <span className="pill pill-green pill-wrap self-start">Indicative pre-screening · not a GBI or GreenRE rating</span>
          <h1 className="hero-title">Check a housing project against green-building criteria</h1>
          <p className="lead lead-lg">
            Score the design on four pillars, then see estimated household bill savings and carbon avoided. It takes about
            15 minutes, and <Link href="/your-data">your answers stay in this browser</Link>.
          </p>
        </div>
        <div className="row gap-12">
          <Link href="/assess/project" className="btn btn-primary">Start new assessment</Link>
          <Link href="/import" className="btn btn-secondary">Import JSON file</Link>
        </div>
      </section>

      <StorageNotice state={state} />
      <ImportNotice state={state} />

      <section className="stack gap-16">
        <div className="row between items-baseline gap-8">
          <h2 className="section-title">Your draft assessments</h2>
          <span className="small">Saved in this browser only · sample data</span>
        </div>

        {(state === 'draft-problems' || state === 'delete-unreadable') && (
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
              <Link href="/import" className="btn btn-secondary">Import JSON file</Link>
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
      <DeleteDialogs state={state} />
    </main>
  );
}
