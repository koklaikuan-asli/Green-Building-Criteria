import type { Assessment } from '@/lib/schema';
import { toExportFile } from '@/lib/schema';

// Export a draft as a JSON file (issue #14, ARCHITECTURE.md §5.5). Pure: the caller passes
// the time. The browser download itself is in ./download (client only).

/**
 * The text of the exported file: the format in docs/export-format.md, pretty-printed. Results
 * pass the factor set version their numbers were worked out with (#22).
 */
export function exportText(assessment: Assessment, exportedAt: string, factorSetVersion?: string): string {
  return `${JSON.stringify(toExportFile(assessment, exportedAt, factorSetVersion), null, 2)}\n`;
}

/** A file name from the project name, e.g. "Residensi Block A" → "residensi-block-a.json". */
export function exportFileName(assessment: Assessment): string {
  const slug = (assessment.project.name ?? '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
    .replace(/-$/, '');
  return `${slug || 'gacc-assessment'}.json`;
}
