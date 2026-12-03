import { criteriaSets as knownCriteriaSets, currentCriteriaSet } from '@/config/criteria';
import { checkAnswer } from '@/lib/assessment/answers';
import type { StorageAdapter } from '@/lib/persistence';
import type { Answers, Assessment, CriteriaSet, Criterion, ExportFile } from '@/lib/schema';
import { parseExportText } from '@/lib/schema';

// Import a draft from an exported JSON file (issue #14), following the flow in
// docs/states.md, "Import JSON file". The file is read and validated in the browser and
// nothing is saved until the user confirms. Deterministic: the caller passes the time and
// any new ID.

/** Bigger than any real export by far; stops a wrong file from being read into memory. */
export const MAX_IMPORT_BYTES = 1_000_000;

/** The chosen file, as the browser gives it (`File.name`, `File.size`, `await File.text()`). */
export interface ImportFileInput {
  name: string;
  size: number;
  text: string;
}

/** What the Preview step shows, so the user can check it's the right file. */
export interface ImportPreview {
  name?: string;
  agency?: string;
  state?: string;
  units?: number;
  /** Criteria answered in the file. */
  answeredCount: number;
  criteriaSetVersion: string;
  exportedAt: string;
}

/** The file's criteria set is older than the current one: "Import and update to 2026.1". */
export interface OlderSet {
  from: string;
  to: string;
  /** Criteria whose answers updating would clear: changed or removed since `from`. */
  cleared: string[];
}

export type ImportCheck =
  /** "site-photos.zip isn't an assessment file". */
  | { status: 'wrong-type'; fileName: string }
  /** "residensi-a.json couldn't be imported", with each problem. */
  | { status: 'invalid'; fileName: string; problems: string[] }
  | {
      status: 'ready';
      fileName: string;
      file: ExportFile;
      preview: ImportPreview;
      /** null when the file uses the current criteria set. */
      olderSet: OlderSet | null;
      /** The draft with the same ID already in this browser ("Already saved here"), else null. */
      existing: Assessment | null;
    };

/** Add the file as it is; replace the copy saved here; or keep both, the import under a new ID. */
export type ImportChoice = 'add' | 'replace' | 'copy';

export interface ImportOptions {
  /** Every criteria set by version. Defaults to config; tests pass their own. */
  criteriaSets?: Readonly<Record<string, CriteriaSet>>;
  /** The set imports are updated to. Defaults to config. */
  currentSet?: CriteriaSet;
}

/** Orders "2025.2" before "2026.1". Both must match `versionPattern`. */
export function compareVersions(a: string, b: string): number {
  const [ay, an] = a.split('.').map(Number);
  const [by, bn] = b.split('.').map(Number);
  return ay - by || an - bn;
}

const ruleOf = (c: Criterion) => JSON.stringify({ input: c.input, maxPoints: c.maxPoints });

/**
 * Updates answers from an older criteria set to `to`. An answer is kept only when its
 * criterion is unchanged (same input and points) and the answer still fits; changed, removed
 * and new criteria become not answered. When the older set isn't known any more, an answer is
 * kept if it fits the current criterion.
 */
export function updateAnswers(answers: Answers, from: CriteriaSet | undefined, to: CriteriaSet): { answers: Answers; cleared: string[] } {
  const kept: Answers = {};
  const cleared: string[] = [];
  for (const [id, value] of Object.entries(answers)) {
    const now = to.criteria.find((c) => c.id === id);
    const before = from?.criteria.find((c) => c.id === id);
    const unchanged = now !== undefined && (from === undefined || (before !== undefined && ruleOf(before) === ruleOf(now)));
    if (unchanged && checkAnswer(to, id, value).ok) kept[id] = value;
    else cleared.push(id);
  }
  return { answers: kept, cleared: cleared.sort() };
}

/**
 * Reads and checks a chosen file, and looks for a draft with the same ID in this browser.
 * Saves nothing. Rejects with StorageError if the store can't be read.
 */
export async function checkImport(input: ImportFileInput, adapter: StorageAdapter, options: ImportOptions = {}): Promise<ImportCheck> {
  const sets = options.criteriaSets ?? knownCriteriaSets;
  const current = options.currentSet ?? currentCriteriaSet;
  const fileName = input.name;

  if (!/\.json$/i.test(fileName)) return { status: 'wrong-type', fileName };
  if (input.size > MAX_IMPORT_BYTES) {
    return { status: 'invalid', fileName, problems: ['The file is too large to be a GACC assessment file'] };
  }

  const parsed = parseExportText(input.text);
  if (!parsed.ok) return { status: 'invalid', fileName, problems: parsed.problems };
  const { file } = parsed;
  const { assessment } = file;

  const version = assessment.criteriaSetVersion;
  const order = compareVersions(version, current.version);
  if (order > 0) {
    return {
      status: 'invalid',
      fileName,
      problems: [`The file uses criteria set ${version}, which is newer than this version of GACC (${current.version})`],
    };
  }
  const olderSet: OlderSet | null =
    order < 0
      ? { from: version, to: current.version, cleared: updateAnswers(assessment.answers, Object.hasOwn(sets, version) ? sets[version] : undefined, current).cleared }
      : null;

  const found = await adapter.get(assessment.id);
  // A damaged draft with the same ID counts as not there: it can't be read or compared, and
  // importing an earlier export over it is the recovery docs/states.md suggests.
  const existing = found.status === 'ok' ? found.assessment : null;

  const { name, agency, state, units } = assessment.project;
  return {
    status: 'ready',
    fileName,
    file,
    preview: {
      name, agency, state, units,
      answeredCount: Object.keys(assessment.answers).length,
      criteriaSetVersion: version,
      exportedAt: file.exportedAt,
    },
    olderSet,
    existing,
  };
}

/**
 * Saves a checked file as a draft and returns what was saved. Rejects with StorageError.
 *
 * - **add**: the assessment exactly as exported (same ID and dates), so export → import gives
 *   an identical draft. Refused when a draft with that ID is already here: choose replace or copy.
 * - **replace**: overwrites the draft saved here with the file's, exactly as exported.
 * - **copy**: keeps both; the import gets `newId` and is dated `now`.
 *
 * A file from an older criteria set is updated to the current one (see `updateAnswers`) and
 * dated `now`, because its answers changed.
 */
export async function saveImport(
  adapter: StorageAdapter,
  check: Extract<ImportCheck, { status: 'ready' }>,
  choice: ImportChoice,
  context: { now: string; newId?: string; criteriaSets?: Readonly<Record<string, CriteriaSet>>; currentSet?: CriteriaSet },
): Promise<Assessment> {
  if (choice === 'add' && check.existing) throw new Error('A draft with this ID is already saved here: replace it or import a copy');
  if (choice === 'copy' && !context.newId) throw new Error('Importing a copy needs a new ID');

  let assessment: Assessment = structuredClone(check.file.assessment);

  if (check.olderSet) {
    const sets = context.criteriaSets ?? knownCriteriaSets;
    const current = context.currentSet ?? currentCriteriaSet;
    const from = Object.hasOwn(sets, check.olderSet.from) ? sets[check.olderSet.from] : undefined;
    const { answers } = updateAnswers(assessment.answers, from, current);
    assessment = { ...assessment, answers, criteriaSetVersion: current.version, updatedAt: context.now };
  }

  if (choice === 'copy') {
    assessment = { ...assessment, id: context.newId as string, createdAt: context.now, updatedAt: context.now };
  }

  await adapter.save(assessment);
  return assessment;
}
