'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { currentCriteriaSet } from '@/config/criteria';
import BrowserOnlyNote from '@/components/BrowserOnlyNote';
import ConfirmDialog from '@/components/ConfirmDialog';
import { FileIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import { Badge, Button, ButtonLink, Card, DataTable, ProgressBar } from '@/components/ui';
import { createDraft, destinationOf, homeDrafts, updateToCurrentSet, type DraftRow, type HomeDrafts } from '@/lib/assessment';
import { format, formatDate, messages } from '@/lib/i18n';
import { StorageError, type StorageAdapter, type StorageErrorKind } from '@/lib/persistence';
import { useStorage } from '@/lib/persistence/StorageProvider';
import { destinationHref, stepHref } from '@/lib/routes';
import { downloadExport } from '@/lib/transfer/download';

// Home (issue #18): the hero, and the drafts saved in this browser, read through the
// StorageAdapter (#9). States are in docs/states.md, "Home".

const t = messages.home;

type Load = { status: 'loading' } | { status: 'ready'; drafts: HomeDrafts } | { status: 'failed'; error: StorageErrorKind };
type Dialog = null | { kind: 'delete'; row: DraftRow } | { kind: 'delete-damaged'; id: string };

const errorKindOf = (e: unknown): StorageErrorKind => (e instanceof StorageError ? e.kind : 'unknown');

/** Reads the drafts; never rejects. */
async function loadDrafts(adapter: StorageAdapter): Promise<Load> {
  try {
    return { status: 'ready', drafts: homeDrafts(await adapter.list()) };
  } catch (e) {
    return { status: 'failed', error: errorKindOf(e) };
  }
}
const nameOf = (row: DraftRow) => row.assessment.project.name?.trim() || t.untitled;

function StorageNotice({ error }: { error: StorageErrorKind | null }) {
  if (!error) return null;
  const [title, body] =
    error === 'unavailable' ? [t.blockedTitle, t.blockedBody] : error === 'full' ? [t.fullTitle, t.fullBody] : [t.failedTitle, t.failedBody];
  return (
    <Notice tone="error" title={title}>
      <p>{body}</p>
    </Notice>
  );
}

function AttentionNotice({ drafts }: { drafts: HomeDrafts }) {
  if (drafts.needAttention === 0) return null;
  const older = drafts.rows.filter((r) => r.olderSet);
  const damaged = drafts.damaged.length;
  return (
    <Notice tone="warning" title={drafts.needAttention === 1 ? t.attentionOne : format(t.attentionMany, { n: drafts.needAttention })}>
      {older.map((r) => <p key={r.id}>{format(t.attentionOlder, { name: nameOf(r) })}</p>)}
      {damaged > 0 && <p>{damaged === 1 ? t.attentionDamagedOne : format(t.attentionDamagedMany, { n: damaged })}</p>}
    </Notice>
  );
}

function progressText(row: DraftRow) {
  const p = row.progress;
  if (p.complete) return t.progressComplete;
  if (p.answered === 0) return t.progressNotStarted;
  return format(t.progressPillars, { n: p.pillarsComplete, total: p.pillars.length });
}

function DraftProgress({ row }: { row: DraftRow }) {
  return (
    <div className="row flex-nowrap items-center gap-12">
      <ProgressBar percent={row.progress.fraction * 100} width="fixed" label={format(t.progressLabel, { name: nameOf(row) })} />
      <span className="fs-md">{progressText(row)}</span>
    </div>
  );
}

interface RowActions {
  onUpdate: (row: DraftRow) => void;
  onDelete: (row: DraftRow) => void;
  onDeleteDamaged: (id: string) => void;
  busy: boolean;
}

function DraftAction({ row, actions }: { row: DraftRow; actions: RowActions }) {
  const name = <span className="sr-only"> {nameOf(row)}</span>;
  return (
    <span className="text-nowrap">
      {row.olderSet ? (
        <button type="button" className="link-btn" onClick={() => actions.onUpdate(row)} disabled={actions.busy}>
          {t.updateAndOpen}{name}
        </button>
      ) : (
        <Link href={destinationHref(row.destination, row.id)} className="link-btn">
          {row.destination.kind === 'results' ? t.viewResults : t.continue}{name}
        </Link>
      )}
      <button type="button" className="link-btn" onClick={() => actions.onDelete(row)}>{t.delete}{name}</button>
    </span>
  );
}

function DamagedAction({ id, actions }: { id: string; actions: RowActions }) {
  return (
    <button type="button" className="link-btn" onClick={() => actions.onDeleteDamaged(id)}>
      {t.delete}<span className="sr-only"> {t.unreadableName}</span>
    </button>
  );
}

const orDash = (v: string | number | undefined) => (v === undefined || v === '' ? t.notGiven : String(v));

/** A table on tablet and desktop, a list of cards on phones (issue #4). */
function DraftsTable({ drafts, actions }: { drafts: HomeDrafts; actions: RowActions }) {
  return (
    <>
      <DataTable label={t.draftsTitle} minWidth="lg" boxClassName="card card-flush only-wide">
        <thead>
          <tr>
            <th>{t.colProject}</th>
            <th>{t.colAgency}</th>
            <th>{t.colUnits}</th>
            <th>{t.colProgress}</th>
            <th>{t.colEdited}</th>
            <th><span className="sr-only">{t.colAction}</span></th>
          </tr>
        </thead>
        <tbody>
          {drafts.rows.map((row) => (
            <tr key={row.id}>
              <td className="fw-semibold">
                <div className="stack gap-4">
                  <span>{nameOf(row)}</span>
                  {row.olderSet && <Badge tone="amber" className="self-start">{format(t.olderSet, { version: row.olderSet })}</Badge>}
                </div>
              </td>
              <td className="muted">{orDash(row.assessment.project.agency)}</td>
              <td className="muted">{orDash(row.assessment.project.units)}</td>
              <td><DraftProgress row={row} /></td>
              <td className="muted">{formatDate(row.assessment.updatedAt)}</td>
              <td className="text-right"><DraftAction row={row} actions={actions} /></td>
            </tr>
          ))}
          {drafts.damaged.map((d) => (
            <tr key={d.id}>
              <td className="fw-semibold">
                <div className="stack gap-4">
                  <span>{t.unreadableName}</span>
                  <Badge tone="red" className="self-start">{t.cantBeRead}</Badge>
                </div>
              </td>
              <td className="muted">{t.notGiven}</td>
              <td className="muted">{t.notGiven}</td>
              <td><span className="fs-md muted">{t.damaged}</span></td>
              <td className="muted">{t.notGiven}</td>
              <td className="text-right"><DamagedAction id={d.id} actions={actions} /></td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <ul className="card card-flush list-plain item-list only-narrow" aria-label={t.draftsTitle}>
        {drafts.rows.map((row) => (
          <li key={row.id}>
            <div className="item-head">
              <span className="item-title">{nameOf(row)}</span>
              <DraftAction row={row} actions={actions} />
            </div>
            {row.olderSet && <Badge tone="amber" className="self-start">{format(t.olderSet, { version: row.olderSet })}</Badge>}
            <p className="item-meta">
              {format(t.unitsMeta, {
                agency: orDash(row.assessment.project.agency),
                units: orDash(row.assessment.project.units),
                date: formatDate(row.assessment.updatedAt),
              })}
            </p>
            <DraftProgress row={row} />
          </li>
        ))}
        {drafts.damaged.map((d) => (
          <li key={d.id}>
            <div className="item-head">
              <span className="item-title">{t.unreadableName}</span>
              <DamagedAction id={d.id} actions={actions} />
            </div>
            <Badge tone="red" className="self-start">{t.cantBeRead}</Badge>
            <span className="fs-md muted">{t.damaged}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

/** `importedId`: the draft just imported (Home is opened as /?imported=<id> after an import). */
export default function HomeView({ importedId }: { importedId: string | null }) {
  const adapter = useStorage();
  const router = useRouter();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  /** The last start, update or delete that failed. */
  const [actionError, setActionError] = useState<StorageErrorKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const refresh = useCallback(async () => setLoad(await loadDrafts(adapter)), [adapter]);

  useEffect(() => {
    let live = true;
    void loadDrafts(adapter).then((next) => {
      if (live) setLoad(next);
    });
    return () => {
      live = false;
    };
  }, [adapter]);

  // Coming back with the browser's Back button can restore this page from its cache, still
  // marked busy from the action that navigated away: clear it so the buttons work again.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(false);
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);

  /** Runs a storage action; on failure shows the matching storage notice. */
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (e) {
      setActionError(errorKindOf(e));
      setBusy(false);
    }
  };

  const start = () =>
    run(async () => {
      const draft = await createDraft(adapter, crypto.randomUUID(), new Date().toISOString());
      router.push(stepHref('project', draft.id));
    });

  const closeDialog = () => {
    setDialog(null);
    headingRef.current?.focus();
  };

  /** Deletes a draft. The dialog closes either way, so a failure notice isn't hidden behind it. */
  const remove = async (id: string) => {
    await run(async () => {
      await adapter.delete(id);
      await refresh();
      setBusy(false);
    });
    closeDialog();
  };

  const actions: RowActions = {
    busy,
    onDelete: (row) => setDialog({ kind: 'delete', row }),
    onDeleteDamaged: (id) => setDialog({ kind: 'delete-damaged', id }),
    onUpdate: (row) =>
      run(async () => {
        const updated = updateToCurrentSet(row.assessment, new Date().toISOString());
        await adapter.save(updated);
        router.push(destinationHref(destinationOf(updated, currentCriteriaSet), updated.id));
      }),
  };

  const ready = load.status === 'ready' ? load.drafts : null;
  const imported = ready && importedId ? ready.rows.find((r) => r.id === importedId) : undefined;
  const empty = ready !== null && ready.rows.length === 0 && ready.damaged.length === 0;

  const startButton = (
    <Button variant="primary" onClick={start} disabled={busy}>
      {busy ? t.starting : t.start}
    </Button>
  );
  const importLink = <ButtonLink href="/import">{t.import}</ButtonLink>;

  return (
    <>
      <Card as="section" className="hero row between items-end gap-24">
        <div className="hero-body stack gap-16">
          <Badge tone="green" wrap className="self-start">{t.disclaimer}</Badge>
          <h1 className="hero-title">{t.title}</h1>
          <p className="lead lead-lg">
            {t.leadBefore} <Link href="/your-data">{t.leadLink}</Link>.
          </p>
        </div>
        <div className="row gap-12">
          {startButton}
          {importLink}
        </div>
      </Card>

      <StorageNotice error={actionError ?? (load.status === 'failed' ? load.error : null)} />
      {imported && (
        <Notice tone="success" title={format(t.importedTitle, { name: nameOf(imported) })}>
          <p>{t.importedBody}</p>
        </Notice>
      )}

      <section className="stack gap-16">
        <div className="row between items-baseline gap-8">
          <h2 ref={headingRef} tabIndex={-1} className="section-title">{t.draftsTitle}</h2>
          <span className="small">{t.draftsNote}</span>
        </div>

        {ready && <AttentionNotice drafts={ready} />}

        {load.status === 'loading' && <p className="text" role="status">{t.loading}</p>}

        {(empty || load.status === 'failed') && (
          <Card className="empty-state">
            <FileIcon />
            <h3 className="card-title">{t.emptyTitle}</h3>
            <p className="text">{t.emptyBody}</p>
            <div className="row gap-12">
              {startButton}
              {importLink}
            </div>
          </Card>
        )}
        {ready && !empty && <DraftsTable drafts={ready} actions={actions} />}

        <BrowserOnlyNote />
      </section>

      {dialog?.kind === 'delete' && (
        <ConfirmDialog
          title={format(t.deleteTitle, { name: nameOf(dialog.row) })}
          onClose={closeDialog}
          actions={<>
            <Button onClick={closeDialog} data-autofocus>{t.deleteCancel}</Button>
            <Button onClick={() => downloadExport(dialog.row.assessment)}>{t.deleteExport}</Button>
            <Button variant="danger" onClick={() => remove(dialog.row.id)} disabled={busy}>{t.deleteConfirm}</Button>
          </>}
        >
          <p className="text">{t.deleteBody}</p>
          <p className="text">{t.deleteHint}</p>
        </ConfirmDialog>
      )}
      {dialog?.kind === 'delete-damaged' && (
        <ConfirmDialog
          title={t.deleteDamagedTitle}
          onClose={closeDialog}
          actions={<>
            <Button onClick={closeDialog} data-autofocus>{t.deleteCancel}</Button>
            <Button variant="danger" onClick={() => remove(dialog.id)} disabled={busy}>{t.deleteConfirm}</Button>
          </>}
        >
          <p className="text">{t.deleteDamagedBody}</p>
          <p className="text">{t.deleteDamagedHint}</p>
        </ConfirmDialog>
      )}
    </>
  );
}
