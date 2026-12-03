import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { criteriaSet2026_1 } from '@/config/criteria/2026.1';
import { MemoryAdapter, StorageError } from '@/lib/persistence';
import type { Assessment, CriteriaSet } from '@/lib/schema';
import { exportFileSchema } from '@/lib/schema';
import { exportFileName, exportText } from './exportDraft';
import {
  MAX_IMPORT_BYTES,
  checkImport,
  compareVersions,
  saveImport,
  updateAnswers,
  type ImportCheck,
  type ImportOptions,
} from './importDraft';

const T_EXPORT = '2026-12-02T10:00:00.000Z';
const T_IMPORT = '2026-12-03T09:00:00.000Z';

const assessment: Assessment = {
  id: 'a1b2c3',
  project: { name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment', householdSize: 4 },
  answers: { 'PA-01': 'fully', 'PA-04': true, 'EE-02': '3-star' },
  criteriaSetVersion: criteriaSet2026_1.version,
  createdAt: '2026-11-28T09:00:00.000Z',
  updatedAt: '2026-12-01T14:30:00.000Z',
};

const fileOf = (a: Assessment, name = exportFileName(a)) => {
  const text = exportText(a, T_EXPORT);
  return { name, size: text.length, text };
};

function ready(check: ImportCheck) {
  if (check.status !== 'ready') throw new Error(`expected ready, got ${check.status}: ${JSON.stringify(check)}`);
  return check;
}

describe('export', () => {
  it('writes the documented format, readable as JSON', () => {
    const json = JSON.parse(exportText(assessment, T_EXPORT));
    expect(exportFileSchema.parse(json)).toEqual({ format: 'gacc-assessment', formatVersion: 1, exportedAt: T_EXPORT, assessment });
  });

  it('records the factor set version when exported from Results (#22), and still imports', async () => {
    const text = exportText(assessment, T_EXPORT, '2026.1');
    const json = JSON.parse(text);
    expect(json.factorSetVersion).toBe('2026.1');
    expect(json.assessment.criteriaSetVersion).toBe(assessment.criteriaSetVersion);
    expect(Object.keys(JSON.parse(exportText(assessment, T_EXPORT)))).not.toContain('factorSetVersion');
    const check = ready(await checkImport({ name: 'r.json', size: text.length, text }, new MemoryAdapter()));
    expect(check.file.factorSetVersion).toBe('2026.1');
    expect(check.file.assessment).toEqual(assessment);
  });

  it('names the file after the project', () => {
    expect(exportFileName(assessment)).toBe('residensi-block-a.json');
    expect(exportFileName({ ...assessment, project: { name: 'Flat Désa Indah (Fasa 2)' } })).toBe('flat-desa-indah-fasa-2.json');
    expect(exportFileName({ ...assessment, project: {} })).toBe('gacc-assessment.json');
    expect(exportFileName({ ...assessment, project: { name: '***' } })).toBe('gacc-assessment.json');
    expect(exportFileName({ ...assessment, project: { name: 'x'.repeat(200) } })).toMatch(/^x{60}\.json$/);
  });
});

describe('export → import round trip', () => {
  it('gives an identical assessment', async () => {
    const adapter = new MemoryAdapter();
    const check = ready(await checkImport(fileOf(assessment), adapter));
    const saved = await saveImport(adapter, check, 'add', { now: T_IMPORT });
    expect(saved).toEqual(assessment);
    const stored = await adapter.get(assessment.id);
    expect(stored).toEqual({ status: 'ok', assessment });
  });

  it('gives an identical assessment for an empty new draft too', async () => {
    const empty: Assessment = { ...assessment, project: {}, answers: {} };
    const adapter = new MemoryAdapter();
    const saved = await saveImport(adapter, ready(await checkImport(fileOf(empty), adapter)), 'add', { now: T_IMPORT });
    expect(saved).toEqual(empty);
  });
});

describe('checkImport: rejected files', () => {
  const adapter = new MemoryAdapter();

  it('says a file that is not .json is not an assessment file', async () => {
    expect(await checkImport({ name: 'site-photos.zip', size: 10, text: 'PK' }, adapter)).toEqual({
      status: 'wrong-type', fileName: 'site-photos.zip',
    });
    expect((await checkImport({ ...fileOf(assessment), name: 'RESIDENSI.JSON' }, adapter)).status).toBe('ready');
  });

  it('refuses a file too large to be an export, before reading it', async () => {
    expect(await checkImport({ name: 'big.json', size: MAX_IMPORT_BYTES + 1, text: '' }, adapter)).toEqual({
      status: 'invalid', fileName: 'big.json', problems: ['The file is too large to be a GACC assessment file'],
    });
  });

  it.each([
    ['text that is not JSON', 'not json at all', ['The file isn’t valid JSON']],
    ['JSON that is not a GACC file', '{"name":"something else"}', ['This isn’t a GACC assessment file']],
    ['a newer export format', JSON.stringify({ ...JSON.parse(exportText(assessment, T_EXPORT)), formatVersion: 2 }), undefined],
  ])('lists readable problems for %s', async (_label, text, problems) => {
    const check = await checkImport({ name: 'residensi-a.json', size: text.length, text }, adapter);
    expect(check.status).toBe('invalid');
    if (check.status === 'invalid' && problems) expect(check.problems).toEqual(problems);
    if (check.status === 'invalid') expect(check.problems.length).toBeGreaterThan(0);
  });

  it('names each broken field and answer', async () => {
    const broken = JSON.parse(exportText(assessment, T_EXPORT));
    broken.assessment.project.units = 'four hundred';
    broken.assessment.answers['EE-02'] = { stars: 6 };
    const text = JSON.stringify(broken);
    const check = await checkImport({ name: 'residensi-a.json', size: text.length, text }, adapter);
    expect(check).toEqual({
      status: 'invalid',
      fileName: 'residensi-a.json',
      problems: expect.arrayContaining(['Project details: number of units is not valid', 'EE-02: the answer is not valid']),
    });
  });

  it('refuses a file from a newer criteria set than this app has', async () => {
    const check = await checkImport(fileOf({ ...assessment, criteriaSetVersion: '2027.1' }), adapter);
    expect(check).toEqual({
      status: 'invalid',
      fileName: 'residensi-block-a.json',
      problems: ['The file uses criteria set 2027.1, which is newer than this version of GACC (2026.1)'],
    });
  });

  it('saves nothing when a file is rejected', async () => {
    const empty = new MemoryAdapter();
    await checkImport({ name: 'x.json', size: 3, text: '{}' }, empty);
    expect(empty.saveCount).toBe(0);
    expect((await empty.list()).drafts).toEqual([]);
  });
});

describe('checkImport: preview', () => {
  it('shows the project, answers, criteria set and export date, and saves nothing', async () => {
    const adapter = new MemoryAdapter();
    const check = ready(await checkImport(fileOf(assessment), adapter));
    expect(check.preview).toEqual({
      name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480,
      answeredCount: 3, criteriaSetVersion: '2026.1', exportedAt: T_EXPORT,
    });
    expect(check.olderSet).toBeNull();
    expect(check.existing).toBeNull();
    expect(adapter.saveCount).toBe(0);
  });

  it('passes on a storage error, so the screen can show it', async () => {
    const adapter = new MemoryAdapter();
    adapter.failWith = 'unavailable';
    await expect(checkImport(fileOf(assessment), adapter)).rejects.toBeInstanceOf(StorageError);
  });
});

describe('already saved here', () => {
  const edited: Assessment = { ...assessment, answers: { 'PA-01': 'partly' }, updatedAt: '2026-12-02T16:00:00.000Z' };

  async function withCopy() {
    const adapter = new MemoryAdapter([edited]);
    const check = ready(await checkImport(fileOf(assessment), adapter));
    return { adapter, check };
  }

  it('finds the draft with the same ID, to compare dates', async () => {
    const { check } = await withCopy();
    expect(check.existing).toEqual(edited);
  });

  it('refuses to add over it without a choice', async () => {
    const { adapter, check } = await withCopy();
    await expect(saveImport(adapter, check, 'add', { now: T_IMPORT })).rejects.toThrow(/replace it or import a copy/);
    expect((await adapter.get(assessment.id))).toEqual({ status: 'ok', assessment: edited });
  });

  it('"Replace my copy" overwrites it with the file, exactly as exported', async () => {
    const { adapter, check } = await withCopy();
    await saveImport(adapter, check, 'replace', { now: T_IMPORT });
    expect(await adapter.get(assessment.id)).toEqual({ status: 'ok', assessment });
  });

  it('"Import as a copy" keeps both, the import under a new ID dated now', async () => {
    const { adapter, check } = await withCopy();
    const copy = await saveImport(adapter, check, 'copy', { now: T_IMPORT, newId: 'new-id' });
    expect(copy).toEqual({ ...assessment, id: 'new-id', createdAt: T_IMPORT, updatedAt: T_IMPORT });
    const { drafts } = await adapter.list();
    expect(drafts.map((d) => d.id).sort()).toEqual(['a1b2c3', 'new-id']);
    expect(await adapter.get(assessment.id)).toEqual({ status: 'ok', assessment: edited });
  });

  it('needs a new ID to import a copy', async () => {
    const { adapter, check } = await withCopy();
    await expect(saveImport(adapter, check, 'copy', { now: T_IMPORT })).rejects.toThrow(/new ID/);
  });
});

describe('files from an older criteria set', () => {
  // A made-up older set: PA-01 had different options, EE-09 has since been removed.
  const pa01 = criteriaSet2026_1.criteria.find((c) => c.id === 'PA-01')!;
  const older: CriteriaSet = {
    ...criteriaSet2026_1,
    version: '2025.2',
    criteria: [
      ...criteriaSet2026_1.criteria.map((c) =>
        c.id === 'PA-01' && c.input.kind === 'select'
          ? { ...c, input: { ...c.input, options: c.input.options.map((o) => ({ ...o, points: o.points === 0 ? 0 : o.points + 1 })) } }
          : c,
      ),
      { ...pa01, id: 'EE-09', pillar: 'energy' as const },
    ],
  };
  const options: ImportOptions = { criteriaSets: { '2025.2': older, '2026.1': criteriaSet2026_1 }, currentSet: criteriaSet2026_1 };
  const oldDraft: Assessment = {
    ...assessment,
    criteriaSetVersion: '2025.2',
    answers: { 'PA-01': 'fully', 'PA-04': true, 'EE-02': '3-star', 'EE-09': 'fully' },
  };

  it('orders versions by year, then release', () => {
    expect(compareVersions('2025.2', '2026.1')).toBeLessThan(0);
    expect(compareVersions('2026.10', '2026.9')).toBeGreaterThan(0);
    expect(compareVersions('2026.1', '2026.1')).toBe(0);
  });

  it('says which answers updating would clear: changed and removed criteria', async () => {
    const check = ready(await checkImport(fileOf(oldDraft), new MemoryAdapter(), options));
    expect(check.olderSet).toEqual({ from: '2025.2', to: '2026.1', cleared: ['EE-09', 'PA-01'] });
    expect(check.preview.criteriaSetVersion).toBe('2025.2');
  });

  it('"Import and update" keeps unchanged answers, clears the rest and moves to the current set', async () => {
    const adapter = new MemoryAdapter();
    const check = ready(await checkImport(fileOf(oldDraft), adapter, options));
    const saved = await saveImport(adapter, check, 'add', { now: T_IMPORT, ...options });
    expect(saved).toEqual({
      ...oldDraft,
      answers: { 'PA-04': true, 'EE-02': '3-star' },
      criteriaSetVersion: '2026.1',
      updatedAt: T_IMPORT,
    });
    expect(await adapter.get(oldDraft.id)).toEqual({ status: 'ok', assessment: saved });
  });

  it('keeps answers that still fit when the older set is no longer known', () => {
    const { answers, cleared } = updateAnswers(
      { 'PA-01': 'fully', 'PA-04': 'yes', 'EE-09': true },
      undefined,
      criteriaSet2026_1,
    );
    expect(answers).toEqual({ 'PA-01': 'fully' });
    expect(cleared).toEqual(['EE-09', 'PA-04']);
  });

  it('does not change the file it was given', async () => {
    const adapter = new MemoryAdapter();
    const check = ready(await checkImport(fileOf(oldDraft), adapter, options));
    const before = structuredClone(check.file);
    await saveImport(adapter, check, 'add', { now: T_IMPORT, ...options });
    expect(check.file).toEqual(before);
  });
});

describe('published JSON schema', () => {
  it('matches the Zod schema (regenerate with `npx vitest run -u`)', async () => {
    const schema = z.toJSONSchema(exportFileSchema, { target: 'draft-2020-12' });
    await expect(`${JSON.stringify(schema, null, 2)}\n`).toMatchFileSnapshot('../../docs/export-format.schema.json');
  });
});
