import { projectDetailsDraftSchema, type ProjectDetailsDraft } from '@/lib/schema';

// The Project details form (issue #19): turning what the inputs hold into the draft's
// project details for autosave. Pure. Validation is the project schema (#6), through the form.

/** The fields in screen order, for autosave and the error summary. */
export const projectFields = ['name', 'agency', 'state', 'units', 'unitType', 'floorAreaM2', 'householdSize', 'stage'] as const;
export type ProjectField = (typeof projectFields)[number];

const numberFields: readonly ProjectField[] = ['units', 'floorAreaM2', 'householdSize'];

/** A number input's text as a number: blank or not a finite number is "not given". */
export function numberFromInput(text: unknown): number | undefined {
  if (typeof text === 'number') return Number.isFinite(text) ? text : undefined;
  if (typeof text !== 'string' || text.trim() === '') return undefined;
  const n = Number(text);
  return Number.isFinite(n) ? n : undefined;
}

/** A text input's or select's value: blank is "not given". */
export function textFromInput(text: unknown): string | undefined {
  return typeof text === 'string' && text !== '' ? text : undefined;
}

/**
 * What the form holds, as the draft's project details for autosave. Every field is kept as
 * it is while the user types (out-of-range numbers included, so nothing they enter is lost);
 * a value the draft can't hold at all, such as an unknown agency, is left out.
 */
export function toProjectDraft(values: Readonly<Record<string, unknown>>): ProjectDetailsDraft {
  const draft: Record<string, unknown> = {};
  for (const field of projectFields) {
    const value = numberFields.includes(field) ? numberFromInput(values[field]) : textFromInput(values[field]);
    if (value === undefined) continue;
    const one = projectDetailsDraftSchema.shape[field].safeParse(value);
    if (one.success && one.data !== undefined) draft[field] = one.data;
  }
  return draft as ProjectDetailsDraft;
}
