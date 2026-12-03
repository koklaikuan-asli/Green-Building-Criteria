import type { Page } from '@playwright/test';

// An axe-core scan of the page as it is now (issue #26). axe is injected from node_modules,
// so the app itself never loads it.

const axePath = require.resolve('axe-core/axe.min.js');

/** WCAG 2.1 A and AA rules: any violation fails. */
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export interface AxeFinding {
  id: string;
  impact: string | null;
  help: string;
  targets: string[];
}

interface AxeResult {
  id: string;
  impact?: string | null;
  help: string;
  tags: string[];
  nodes: { target: unknown[] }[];
}

/**
 * Every WCAG 2.1 A/AA violation, plus best-practice ones that axe rates critical or serious.
 * Returns plain findings so a failing test prints which rule and which element.
 */
export async function axeFindings(page: Page): Promise<AxeFinding[]> {
  await page.addScriptTag({ path: axePath });
  const violations = await page.evaluate(async (tags) => {
    const axe = (window as unknown as { axe: { run: (ctx: Document, opts: object) => Promise<{ violations: AxeResult[] }> } }).axe;
    const result = await axe.run(document, { runOnly: { type: 'tag', values: [...tags, 'best-practice'] } });
    return result.violations;
  }, WCAG);
  return violations
    .filter((v) => v.tags.some((tag) => WCAG.includes(tag)) || v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({ id: v.id, impact: v.impact ?? null, help: v.help, targets: v.nodes.map((n) => n.target.join(' ')) }));
}
