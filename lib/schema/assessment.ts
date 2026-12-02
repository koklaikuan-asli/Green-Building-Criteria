import { z } from 'zod';
import { versionPattern } from './criteria';
import { projectDetailsDraftSchema } from './project';

// A draft assessment: what is saved in the browser (#9) and exported as JSON (#14).
// No database in the MVP (ADR-01); this is the data model.

/** Criterion IDs look like "PA-01", "EE-05". */
export const criterionIdPattern = /^[A-Z]{2}-\d{2}$/;

/**
 * An answer to one criterion: a boolean for yes/no, an option `value` for select,
 * or a number for number criteria. Unanswered criteria are left out of `answers`.
 * Whether an answer fits its criterion is checked against the criteria set (#9).
 */
export const answerValueSchema = z.union([z.boolean(), z.string().min(1), z.number().finite()]);
export type AnswerValue = z.infer<typeof answerValueSchema>;

export const answersSchema = z.record(
  z.string().regex(criterionIdPattern, 'Criterion IDs look like "EE-02"'),
  answerValueSchema,
);
export type Answers = z.infer<typeof answersSchema>;

export const assessmentSchema = z.object({
  id: z.string().min(1),
  project: projectDetailsDraftSchema,
  answers: answersSchema,
  /** The criteria set the answers were given against, e.g. "2026.1". */
  criteriaSetVersion: z.string().regex(versionPattern, 'Criteria set versions look like "2026.1"'),
  /** ISO date-times. `updatedAt` is "Last edited" on Home. */
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Assessment = z.infer<typeof assessmentSchema>;
