import { z } from 'zod';
import { assessmentSchema } from './assessment';

// The JSON file users export and import (#14). Validated with Zod before use,
// so a hand-edited or partial file is rejected with readable problems.

export const EXPORT_FORMAT = 'gacc-assessment' as const;
export const EXPORT_FORMAT_VERSION = 1 as const;

export const exportFileSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  formatVersion: z.literal(EXPORT_FORMAT_VERSION),
  exportedAt: z.iso.datetime(),
  /**
   * The factor set the results were worked out with, when exported from Results (#22). Left
   * out of exports made before there were results. Shown, not used: results are worked out
   * again on import (#13).
   */
  factorSetVersion: z.string().min(1).optional(),
  assessment: assessmentSchema,
});
export type ExportFile = z.infer<typeof exportFileSchema>;

export type ParseResult = { ok: true; file: ExportFile } | { ok: false; problems: string[] };

/** Import-error labels. Every ProjectDetails field must have one (checked by a unit test). */
export const fieldLabels: Record<string, string> = {
  'assessment.project.name': 'Project details: project name',
  'assessment.project.agency': 'Project details: agency',
  'assessment.project.state': 'Project details: state',
  'assessment.project.units': 'Project details: number of units',
  'assessment.project.unitType': 'Project details: main unit type',
  'assessment.project.floorAreaM2': 'Project details: floor area',
  'assessment.project.householdSize': 'Project details: household size',
  'assessment.project.stage': 'Project details: development stage',
  'assessment.criteriaSetVersion': 'The criteria set version',
  'assessment.createdAt': 'The date it was created',
  'assessment.updatedAt': 'The date it was last edited',
  'assessment.id': 'The assessment ID',
  exportedAt: 'The export date',
  factorSetVersion: 'The factor set version',
};

/** The value at `path` in the imported data, or undefined if any step is absent. */
function valueAt(input: unknown, path: PropertyKey[]): unknown {
  let current: unknown = input;
  for (const key of path) {
    if (typeof current !== 'object' || current === null) return undefined;
    current = (current as Record<PropertyKey, unknown>)[key];
  }
  return current;
}

function describe(issue: z.core.$ZodIssue, input: unknown): string {
  const path = issue.path.map(String);
  const key = path.join('.');
  const label = path[0] === 'assessment' && path[1] === 'answers' && path[2]
    ? `${path[2]}: the answer`
    : fieldLabels[key] ?? (key || 'The file');
  // Zod doesn't report the input by default, so look the value up in the file itself.
  const missing = issue.code === 'invalid_type' && valueAt(input, issue.path) === undefined;
  return missing ? `${label} is missing` : `${label} is not valid`;
}

/** Validates already-parsed JSON. Problems are written for the import error message (docs/states.md). */
export function parseExportFile(input: unknown): ParseResult {
  const looksLikeOurs = typeof input === 'object' && input !== null && (input as { format?: unknown }).format === EXPORT_FORMAT;
  if (!looksLikeOurs) return { ok: false, problems: ['This isn’t a GACC assessment file'] };
  const result = exportFileSchema.safeParse(input);
  if (result.success) return { ok: true, file: result.data };
  const problems = [...new Set(result.error.issues.map((issue) => describe(issue, input)))];
  return { ok: false, problems };
}

/** Parses the text of an imported file. */
export function parseExportText(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, problems: ['The file isn’t valid JSON'] };
  }
  return parseExportFile(json);
}

/** Builds the file to download for an assessment, with the factor set version when exported from Results. */
export function toExportFile(assessment: ExportFile['assessment'], exportedAt: string, factorSetVersion?: string): ExportFile {
  return {
    format: EXPORT_FORMAT,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt,
    ...(factorSetVersion === undefined ? {} : { factorSetVersion }),
    assessment,
  };
}
