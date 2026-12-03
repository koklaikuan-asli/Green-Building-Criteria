'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { criteriaSets, currentCriteriaSet } from '@/config/criteria';
import { FileIcon, LockIcon } from '@/components/Icons';
import Notice from '@/components/Notice';
import { Badge, Button, ButtonLink, Callout, Card } from '@/components/ui';
import { format, formatDate, messages } from '@/lib/i18n';
import { StorageError, type StorageErrorKind } from '@/lib/persistence';
import { useStorage } from '@/lib/persistence/StorageProvider';
import { importedHref } from '@/lib/routes';
import { checkImport, MAX_IMPORT_BYTES, saveImport, type ImportCheck, type ImportChoice } from '@/lib/transfer';

// Import JSON file (issues #5, #14, #18): choose a file, check it, then import. The file is
// read and validated in the browser; nothing is saved until the user confirms. States are in
// docs/states.md, "Import JSON file".

const t = messages.importFlow;
const current = currentCriteriaSet.version;

type Ready = Extract<ImportCheck, { status: 'ready' }>;
type State =
  | { status: 'choose' }
  | { status: 'reading' }
  | { status: 'wrong-type' | 'read-failed'; fileName: string }
  | { status: 'invalid'; fileName: string; problems: string[] }
  /** Browser storage couldn't be read while checking the file. */
  | { status: 'storage'; error: StorageErrorKind }
  | { status: 'ready'; check: Ready; size: number };

const errorKindOf = (e: unknown): StorageErrorKind => (e instanceof StorageError ? e.kind : 'unknown');

function ImportSteps({ at }: { at: number }) {
  const steps = [t.stepChoose, t.stepCheck];
  return (
    <ol className="list-plain row gap-8 small" aria-label={t.stepsLabel}>
      {steps.map((s, i) => (
        <li key={s} aria-current={i === at ? 'step' : undefined} className={i === at ? 'fw-semibold ink' : undefined}>
          {i + 1} · {s}{i < steps.length - 1 && <span aria-hidden="true"> →</span>}
        </li>
      ))}
    </ol>
  );
}

function StorageNotice({ error }: { error: StorageErrorKind }) {
  const [title, body] =
    error === 'unavailable'
      ? [t.storageBlockedTitle, t.storageBlockedBody]
      : error === 'full'
        ? [t.storageFullTitle, t.storageFullBody]
        : [t.storageFailedTitle, t.storageFailedBody];
  return (
    <Notice id="import-error" tone="error" title={title}>
      <p>{body}</p>
    </Notice>
  );
}

/** What the file contains, so the user can check it's the right one before importing. */
function Preview({ check, size }: { check: Ready; size: number }) {
  const p = check.preview;
  const fileSet = Object.hasOwn(criteriaSets, p.criteriaSetVersion) ? criteriaSets[p.criteriaSetVersion] : currentCriteriaSet;
  const headingRef = useRef<HTMLHeadingElement>(null);
  // Move focus to the preview once the file is checked, so screen readers hear what it is.
  useEffect(() => headingRef.current?.focus(), []);
  const or = (v: string | number | undefined) => (v === undefined || v === '' ? t.notGiven : String(v));
  return (
    <Card as="section" padding="lg" className="stack gap-16" aria-labelledby="preview-title">
      <div className="stack gap-4">
        <span className="eyebrow">{format(t.previewSize, { file: check.fileName, kb: Math.max(1, Math.round(size / 1024)) })}</span>
        <h2 id="preview-title" ref={headingRef} tabIndex={-1} className="card-title">{p.name?.trim() || t.untitled}</h2>
      </div>
      <dl className="facts">
        <div><dt className="small">{t.factAgency}</dt><dd>{or(p.agency)}</dd></div>
        <div><dt className="small">{t.factState}</dt><dd>{or(p.state)}</dd></div>
        <div><dt className="small">{t.factUnits}</dt><dd>{or(p.units)}</dd></div>
        <div><dt className="small">{t.factAnswered}</dt><dd>{format(t.answered, { n: p.answeredCount, total: fileSet.criteria.length })}</dd></div>
        <div>
          <dt className="small">{t.factSet}</dt>
          <dd>{check.olderSet ? <Badge tone="amber">{format(t.olderPill, { version: p.criteriaSetVersion })}</Badge> : p.criteriaSetVersion}</dd>
        </div>
        <div><dt className="small">{t.factExported}</dt><dd>{formatDate(p.exportedAt)}</dd></div>
      </dl>
      <p className="text">{t.previewNote}</p>
    </Card>
  );
}

export default function ImportView() {
  const adapter = useStorage();
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ status: 'choose' });
  const [saving, setSaving] = useState(false);
  /** Saving the checked file failed; the preview stays so the user can try again. */
  const [saveError, setSaveError] = useState<StorageErrorKind | null>(null);

  const chooseAgain = () => {
    setSaveError(null);
    setState({ status: 'choose' });
    // The picker comes back on the next render; focus it then.
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still fires a change
    if (file) void checkFile(file);
  };

  // Dropping a file on the box (#26) checks it the same way as choosing it. Only the first
  // file counts; the picker is still there for keyboard and screen reader users.
  const [dragging, setDragging] = useState(false);
  const canDrop = state.status !== 'reading';
  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    if (!canDrop || !e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setDragging(true);
  };
  const onDragLeave = (e: DragEvent<HTMLDivElement>) => {
    // Moving onto a child of the box fires dragleave on the box; only count leaving it.
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
  };
  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (canDrop && file) void checkFile(file);
  };

  async function checkFile(file: File) {
    setSaveError(null);
    setState({ status: 'reading' });
    let text = '';
    // checkImport refuses wrong types and oversized files before reading the text.
    if (/\.json$/i.test(file.name) && file.size <= MAX_IMPORT_BYTES) {
      try {
        text = await file.text();
      } catch {
        setState({ status: 'read-failed', fileName: file.name });
        return;
      }
    }
    try {
      const check = await checkImport({ name: file.name, size: file.size, text }, adapter);
      if (check.status === 'ready') setState({ status: 'ready', check, size: file.size });
      else setState(check);
    } catch (err) {
      setState({ status: 'storage', error: errorKindOf(err) });
    }
  }

  const save = async (check: Ready, choice: ImportChoice) => {
    setSaving(true);
    setSaveError(null);
    try {
      const saved = await saveImport(adapter, check, choice, {
        now: new Date().toISOString(),
        newId: choice === 'copy' ? crypto.randomUUID() : undefined,
      });
      router.push(importedHref(saved.id));
    } catch (err) {
      setSaving(false);
      setSaveError(errorKindOf(err));
    }
  };

  const choosing = state.status !== 'ready';
  const hasError = state.status === 'wrong-type' || state.status === 'invalid' || state.status === 'read-failed' || state.status === 'storage';

  return (
    <main className="wrap page-tight">
      <div className="stack gap-8">
        <Link href="/" className="link-btn link-flush self-start">{t.back}</Link>
        <h1 className="title">{t.title}</h1>
        <p className="lead">{t.lead}</p>
        <ImportSteps at={choosing ? 0 : 1} />
      </div>

      {state.status === 'wrong-type' && (
        <Notice id="import-error" tone="error" title={format(t.wrongTypeTitle, { file: state.fileName })}>
          <p>{t.wrongTypeBody}</p>
        </Notice>
      )}
      {state.status === 'read-failed' && (
        <Notice id="import-error" tone="error" title={format(t.readFailedTitle, { file: state.fileName })}>
          <p>{t.readFailedBody}</p>
        </Notice>
      )}
      {state.status === 'invalid' && (
        <Notice id="import-error" tone="error" title={format(t.invalidTitle, { file: state.fileName })}>
          <p>{state.problems.length === 1 ? t.invalidOne : format(t.invalidMany, { n: state.problems.length })}</p>
          <ul>{state.problems.map((p, i) => <li key={i}>{p}</li>)}</ul>
          <p>{t.invalidHint}</p>
        </Notice>
      )}
      {state.status === 'storage' && <StorageNotice error={state.error} />}
      {saveError && <StorageNotice error={saveError} />}

      {choosing ? (
        <>
          <div
            className={['dropzone', hasError && 'dropzone-error', dragging && 'dropzone-over'].filter(Boolean).join(' ')}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
          >
            <FileIcon />
            <label htmlFor="import-file">{t.picker}</label>
            <input
              ref={inputRef}
              id="import-file"
              type="file"
              accept=".json,application/json"
              onChange={onFile}
              disabled={state.status === 'reading'}
              aria-describedby={hasError ? 'import-error import-file-hint' : 'import-file-hint'}
              {...(hasError ? { 'aria-invalid': true as const } : {})}
            />
            <p id="import-file-hint" className="small">{t.pickerHint}</p>
            {state.status === 'reading' && <p className="small" role="status">{t.reading}</p>}
          </div>
          <div className="page-actions">
            <ButtonLink href="/">{t.cancel}</ButtonLink>
          </div>
        </>
      ) : (
        <ReadyStep check={state.check} size={state.size} saving={saving} onChooseAgain={chooseAgain} onSave={(c) => save(state.check, c)} />
      )}

      <Callout icon={<LockIcon />}>
        <p className="text">
          {t.browserOnly} <Link href="/your-data">{t.browserOnlyLink}</Link>
        </p>
      </Callout>
    </main>
  );
}

function ReadyStep({
  check,
  size,
  saving,
  onChooseAgain,
  onSave,
}: {
  check: Ready;
  size: number;
  saving: boolean;
  onChooseAgain: () => void;
  onSave: (choice: ImportChoice) => void;
}) {
  const { olderSet, existing, preview } = check;
  const name = preview.name?.trim() || t.untitled;
  return (
    <>
      {olderSet && (
        <Notice tone="warning" title={format(t.olderTitle, { version: olderSet.from })}>
          <p>{format(t.olderBody, { current: olderSet.to })}</p>
          {olderSet.cleared.length > 0 && <p>{format(t.olderCleared, { ids: olderSet.cleared.join(', ') })}</p>}
        </Notice>
      )}
      {existing && (
        <Notice tone="warning" title={t.savedTitle}>
          <p>
            {format(t.savedBody, { name, edited: formatDate(existing.updatedAt), exported: formatDate(preview.exportedAt) })}
            {preview.exportedAt < existing.updatedAt && <> {t.savedOlder}</>}
          </p>
          <p>{t.savedChoice}</p>
        </Notice>
      )}

      <Preview check={check} size={size} />

      <div className="page-actions">
        <Button onClick={onChooseAgain} disabled={saving}>{t.chooseAnother}</Button>
        <div className="row gap-12">
          {existing ? (
            <>
              <Button onClick={() => onSave('replace')} disabled={saving}>{t.replace}</Button>
              <Button variant="primary" onClick={() => onSave('copy')} disabled={saving}>{saving ? t.importing : t.importCopy}</Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => onSave('add')} disabled={saving}>
              {saving ? t.importing : olderSet ? format(t.importUpdate, { version: current }) : t.importDraft}
            </Button>
          )}
        </div>
      </div>
    </>
  );
}
