import { describe, expect, it } from 'vitest';
import { assessmentSchema } from './assessment';
import { exportFileSchema, fieldLabels, parseExportFile, parseExportText, toExportFile } from './exportFile';
import { projectDetailsSchema } from './project';

const assessment = {
  id: 'a1b2c3',
  project: { name: 'Residensi Block A', agency: 'PR1MA', state: 'Selangor', units: 480, unitType: 'apartment' },
  answers: { 'PA-01': 'fully', 'PA-04': true, 'EE-05': 42.5 },
  criteriaSetVersion: '2026.1',
  createdAt: '2026-11-28T09:00:00Z',
  updatedAt: '2026-12-01T14:30:00Z',
};

const file = toExportFile(assessment as never, '2026-12-02T10:00:00Z');

describe('assessmentSchema', () => {
  it('accepts a draft with partial project details and some answers', () => {
    expect(assessmentSchema.safeParse(assessment).success).toBe(true);
  });

  it('accepts a brand-new draft with nothing filled in', () => {
    expect(assessmentSchema.safeParse({ ...assessment, project: {}, answers: {} }).success).toBe(true);
  });

  it.each([
    ['a malformed criterion ID', { answers: { EE2: 'yes' } }],
    ['an empty select answer', { answers: { 'EE-02': '' } }],
    ['an answer that is not a value', { answers: { 'EE-02': { stars: 6 } } }],
    ['a bad criteria set version', { criteriaSetVersion: 'v1' }],
    ['a date that is not ISO', { updatedAt: '1 Dec 2026' }],
    ['a missing id', { id: undefined }],
  ])('rejects %s', (_label, change) => {
    expect(assessmentSchema.safeParse({ ...assessment, ...change }).success).toBe(false);
  });
});

describe('export file', () => {
  it('round-trips through JSON', () => {
    const parsed = parseExportText(JSON.stringify(file));
    expect(parsed).toEqual({ ok: true, file });
    expect(exportFileSchema.parse(file).formatVersion).toBe(1);
  });

  it('says when the text is not JSON', () => {
    expect(parseExportText('PK\u0003\u0004 not json')).toEqual({ ok: false, problems: ['The file isn’t valid JSON'] });
  });

  it('says when the JSON is not a GACC file', () => {
    expect(parseExportFile({ name: 'something else' })).toEqual({ ok: false, problems: ['This isn’t a GACC assessment file'] });
    expect(parseExportFile([1, 2, 3])).toEqual({ ok: false, problems: ['This isn’t a GACC assessment file'] });
    expect(parseExportFile(null)).toEqual({ ok: false, problems: ['This isn’t a GACC assessment file'] });
  });

  it('rejects a file from a newer export format', () => {
    const result = parseExportFile({ ...file, formatVersion: 2 });
    expect(result.ok).toBe(false);
  });

  it('lists each problem in words the import message can show', () => {
    const broken = {
      ...file,
      assessment: {
        ...file.assessment,
        project: { ...file.assessment.project, units: 'four hundred' },
        answers: { 'EE-02': { stars: 6 } },
        criteriaSetVersion: undefined,
      },
    };
    const result = parseExportFile(broken);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.problems).toEqual(expect.arrayContaining([
        'Project details: number of units is not valid',
        'EE-02: the answer is not valid',
        'The criteria set version is missing',
      ]));
      expect(result.problems).toHaveLength(3);
    }
  });
});

describe('import error labels', () => {
  it('has a readable label for every project details field', () => {
    for (const key of Object.keys(projectDetailsSchema.shape)) {
      expect(fieldLabels[`assessment.project.${key}`], key).toMatch(/^Project details: /);
    }
  });
});
