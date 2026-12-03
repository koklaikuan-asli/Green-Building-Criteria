import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { criteriaSet2026_1 as set } from '@/config/criteria/2026.1';
import pipelineJson from '@/data/mock/pipeline.json';
import type { PipelineProject } from '@/lib/schema';
import { pipelineAgencies } from '@/lib/schema';
import { bandForScore } from '@/lib/scoring';
import { NO_PROJECTS_AGENCY, pipelineRepositoryFor } from './mockStates';
import { MockPipelineRepository } from './repository';
import { agencyFilters, bandOf, countByStage, filterByAgency, summarize } from './summary';

const projects = await new MockPipelineRepository().list();

const project = (overrides: Partial<PipelineProject>): PipelineProject => ({
  id: 'p', name: 'P', agency: 'PR1MA', state: 'Selangor', units: 100, overallPct: 50, stage: 'design', ...overrides,
});

describe('MockPipelineRepository', () => {
  it('serves the 8 mock projects from data/mock/pipeline.json', () => {
    expect(projects).toHaveLength(8);
    expect(projects.map((p) => p.id)).toEqual(pipelineJson.map((p) => p.id));
    expect(projects[0]).toEqual({
      id: 'mock-a', name: 'Residensi Mock A', agency: 'PR1MA', state: 'Selangor', units: 480, overallPct: 57, stage: 'design',
    });
  });

  it('hands out copies, so a caller can’t change the source', async () => {
    const repo = new MockPipelineRepository();
    const first = await repo.list();
    first[0].units = 1;
    expect((await repo.list())[0].units).toBe(480);
  });

  it.each([
    ['an unknown stage', { stage: 'occupied' }],
    ['the "Other" agency', { agency: 'Other' }],
    ['a score above 100', { overallPct: 120 }],
    ['0 units', { units: 0 }],
    ['an unknown state', { state: 'Atlantis' }],
    ['no id', { id: '' }],
  ])('rejects data with %s', (_label, change) => {
    expect(() => new MockPipelineRepository([{ ...pipelineJson[0], ...change }])).toThrow();
  });

  it('rejects duplicate project IDs', () => {
    expect(() => new MockPipelineRepository([pipelineJson[0], pipelineJson[0]])).toThrow(/Duplicate project ID \\"mock-a\\"/); // ZodError messages are JSON
  });

  it('rejects data that is not a list', () => {
    expect(() => new MockPipelineRepository({ projects: [] })).toThrow();
  });
});

describe('filterByAgency', () => {
  it('offers All first, then each agency that runs projects', () => {
    expect(agencyFilters).toEqual(['All', 'KPKT GLC', 'PR1MA', 'SPNB']);
    expect(pipelineAgencies).not.toContain('Other');
  });

  it('All gives every project, in order', () => {
    expect(filterByAgency(projects, 'All')).toEqual(projects);
    expect(filterByAgency(projects, 'All')).not.toBe(projects);
  });

  it.each([
    ['PR1MA', ['mock-a', 'mock-d', 'mock-g']],
    ['SPNB', ['mock-b', 'mock-e', 'mock-h']],
    ['KPKT GLC', ['mock-c', 'mock-f']],
  ] as const)('%s gives only its own projects', (agency, ids) => {
    const rows = filterByAgency(projects, agency);
    expect(rows.map((p) => p.id)).toEqual(ids);
    expect(rows.every((p) => p.agency === agency)).toBe(true);
  });

  it('gives nothing for an agency with no projects', () => {
    expect(filterByAgency(projects.filter((p) => p.agency !== 'SPNB'), 'SPNB')).toEqual([]);
  });
});

describe('summarize', () => {
  it('works out the figures for all agencies', () => {
    expect(summarize(projects, set)).toEqual({
      projects: 8,
      totalUnits: 480 + 220 + 640 + 350 + 160 + 520 + 900 + 140,
      averagePct: (57 + 72 + 34 + 81 + 63 + 45 + 68 + 52) / 8,
      goodOrBetter: 4, // 72, 81, 63, 68
      goodMinPct: 60,
    });
  });

  it.each([
    ['PR1MA', { projects: 3, totalUnits: 1730, averagePct: (57 + 81 + 68) / 3, goodOrBetter: 2 }],
    ['SPNB', { projects: 3, totalUnits: 520, averagePct: (72 + 63 + 52) / 3, goodOrBetter: 2 }],
    ['KPKT GLC', { projects: 2, totalUnits: 1160, averagePct: (34 + 45) / 2, goodOrBetter: 0 }],
  ] as const)('works out the figures for %s', (agency, expected) => {
    const s = summarize(filterByAgency(projects, agency), set);
    expect(s).toMatchObject({ projects: expected.projects, totalUnits: expected.totalUnits, goodOrBetter: expected.goodOrBetter });
    expect(s.averagePct).toBeCloseTo(expected.averagePct, 10);
  });

  it('has no average when there are no projects', () => {
    expect(summarize([], set)).toEqual({ projects: 0, totalUnits: 0, averagePct: null, goodOrBetter: 0, goodMinPct: 60 });
  });

  it('counts Good and Strong as "Good or better", with the scoring engine’s rounding', () => {
    const rows = [59.4, 59.6, 60, 79, 80, 100].map((overallPct, i) => project({ id: `p${i}`, overallPct }));
    expect(rows.map((p) => bandOf(p, set))).toEqual(['emerging', 'good', 'good', 'good', 'strong', 'strong']);
    expect(summarize(rows, set).goodOrBetter).toBe(5);
  });

  it('uses the criteria set’s band thresholds, the same as the scoring engine', () => {
    for (const p of projects) expect(bandOf(p, set), p.id).toBe(bandForScore(p.overallPct, set.bands));
    const stricter = { ...set, bands: set.bands.map((b) => (b.id === 'good' ? { ...b, minPct: 70 } : b)) };
    expect(summarize(projects, stricter)).toMatchObject({ goodOrBetter: 2, goodMinPct: 70 }); // 72, 81
  });

  it('refuses a criteria set without a Good band', () => {
    expect(() => summarize(projects, { ...set, bands: set.bands.filter((b) => b.id !== 'good') })).toThrow(/no Good band/);
  });
});

describe('countByStage', () => {
  it('counts every stage in order, including stages with none', () => {
    expect(countByStage(projects)).toEqual([
      { stage: 'planning', count: 2 },
      { stage: 'design', count: 3 },
      { stage: 'tender', count: 2 },
      { stage: 'construction', count: 1 },
    ]);
    expect(countByStage(filterByAgency(projects, 'KPKT GLC'))).toEqual([
      { stage: 'planning', count: 2 },
      { stage: 'design', count: 0 },
      { stage: 'tender', count: 0 },
      { stage: 'construction', count: 0 },
    ]);
  });
});

describe('screens read the pipeline through the repository', () => {
  const root = join(__dirname, '..', '..');
  function sourceFiles(dir: string): string[] {
    return readdirSync(dir).flatMap((name) => {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) return sourceFiles(path);
      return /\.(ts|tsx)$/.test(name) ? [path] : [];
    });
  }

  it('no file in app/ or components/ imports data/mock', () => {
    const offenders = ['app', 'components']
      .flatMap((d) => sourceFiles(join(root, d)))
      .filter((f) => /from\s+['"][^'"]*data\/mock/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('the pipeline screen imports no mock data module (#25)', () => {
    const files = [join(root, 'components', 'PipelineView.tsx'), ...sourceFiles(join(root, 'app', 'pipeline'))];
    const offenders = files.filter((f) => /from\s+['"][^'"]*(data\/mock|lib\/mockData)['"]/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

describe('pipelineRepositoryFor', () => {
  it('gives no override for the default state, so the hook uses its own repository', () => {
    expect(pipelineRepositoryFor('default')).toBeUndefined();
  });

  it('leaves one agency out for "No projects", so its filter is empty', async () => {
    const repo = pipelineRepositoryFor('no-projects');
    expect(repo).toBe(pipelineRepositoryFor('no-projects'));
    const rows = await repo!.list();
    expect(rows).toEqual(projects.filter((p) => p.agency !== NO_PROJECTS_AGENCY));
    expect(filterByAgency(rows, NO_PROJECTS_AGENCY)).toEqual([]);
    expect(summarize(filterByAgency(rows, NO_PROJECTS_AGENCY), set)).toMatchObject({ projects: 0, averagePct: null });
  });
});
