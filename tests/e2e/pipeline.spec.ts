import { expect, test, type Page } from '@playwright/test';
import { currentCriteriaSet } from '../../config/criteria';
import { format, messages } from '../../lib/i18n';
import { MockPipelineRepository, agencyFilters, countByStage, filterByAgency, summarize, type AgencyFilter } from '../../lib/pipeline';
import { NO_PROJECTS_AGENCY } from '../../lib/pipeline/mockStates';
import { developmentStageLabels, type PipelineProject } from '../../lib/schema';

// The Agency pipeline (issue #25): read through the PipelineRepository (#16), with the filter,
// figures, table and stage chart from lib/pipeline, under the "Mock data" banner.

const t = messages.pipeline;
const locale = messages.meta.locale;
const set = currentCriteriaSet;
const number = (n: number) => n.toLocaleString(locale);

let projects: PipelineProject[];
test.beforeAll(async () => {
  projects = await new MockPipelineRepository().list();
});

const chip = (page: Page, a: AgencyFilter) =>
  page.getByRole('group', { name: t.filterLabel }).getByRole('button', { name: a === 'All' ? t.allAgencies : a, exact: true });

/** The KPI card's value, found by its label. */
const kpi = (page: Page, label: string) => page.locator('.card', { has: page.getByText(label, { exact: true }) }).locator('.stat');

async function expectFigures(page: Page, agency: AgencyFilter) {
  const rows = filterByAgency(projects, agency);
  const s = summarize(rows, set);
  await expect(kpi(page, t.kpiProjects)).toHaveText(number(s.projects));
  await expect(kpi(page, t.kpiUnits)).toHaveText(number(s.totalUnits));
  await expect(kpi(page, t.kpiAverage)).toHaveText(s.averagePct === null ? t.none : format(t.pct, { n: Math.round(s.averagePct) }));
  await expect(kpi(page, t.kpiGood)).toHaveText(format(t.kpiGoodValue, { n: s.goodOrBetter, total: s.projects }));
  await expect(page.getByText(format(t.kpiGoodNote, { pct: s.goodMinPct }))).toBeVisible();

  const body = page.getByRole('table').locator('tbody tr');
  if (rows.length) {
    await expect(body).toHaveCount(rows.length);
    for (const [i, r] of rows.entries()) await expect(body.nth(i).locator('td').first()).toHaveText(r.name);
  }

  const stages = page.getByRole('list', { name: t.stageTitle }).getByRole('listitem');
  const counts = countByStage(rows);
  await expect(stages).toHaveCount(counts.length);
  for (const [i, c] of counts.entries()) await expect(stages.nth(i)).toHaveText(`${developmentStageLabels[c.stage]}${c.count}`);
}

test('keeps the "Mock data" banner', async ({ page }) => {
  await page.goto('/pipeline');
  await expect(page.getByText(`${t.mockLead} ${t.mockBody}`)).toBeVisible();
});

test('each agency filter shows the figures, projects and stages from lib/pipeline', async ({ page }) => {
  await page.goto('/pipeline');
  await expect(page.getByRole('heading', { level: 1, name: t.title })).toBeVisible();
  for (const a of agencyFilters) {
    await chip(page, a).click();
    await expect(chip(page, a)).toHaveAttribute('aria-pressed', 'true');
    await expectFigures(page, a);
  }
});

test('the stage chart reads as text: its bars are hidden from screen readers', async ({ page }) => {
  await page.goto('/pipeline');
  const chart = page.getByRole('list', { name: t.stageTitle });
  await expect(chart.getByRole('listitem')).toHaveCount(countByStage(projects).length);
  await expect(chart.getByRole('progressbar')).toHaveCount(0);
  await expect(chart.locator('.bar[aria-hidden="true"]')).toHaveCount(countByStage(projects).length);
});

test('"No projects" comes from the repository: the agency has no projects and its figures are empty', async ({ page }) => {
  await page.goto('/pipeline?state=no-projects');
  await expect(chip(page, NO_PROJECTS_AGENCY)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('heading', { name: format(t.emptyTitleAgency, { agency: NO_PROJECTS_AGENCY }) })).toBeVisible();
  await expect(kpi(page, t.kpiProjects)).toHaveText('0');
  await expect(kpi(page, t.kpiAverage)).toHaveText(t.none);

  // Every other agency still has its own projects.
  await chip(page, 'All').click();
  const rest = projects.filter((p) => p.agency !== NO_PROJECTS_AGENCY);
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(rest.length);
});
