'use client';

import type { Assessment } from '@/lib/schema';
import { exportFileName, exportText } from './exportDraft';

/**
 * Downloads a draft as a .json file (issue #14). Runs in the browser only; nothing is uploaded.
 * Used by Review's "Export answers as JSON" (#21) and the "Export JSON" buttons in docs/states.md.
 */
export function downloadExport(assessment: Assessment, exportedAt: string = new Date().toISOString()): void {
  const blob = new Blob([exportText(assessment, exportedAt)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = exportFileName(assessment);
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Let the browser start the download before the URL is released.
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
