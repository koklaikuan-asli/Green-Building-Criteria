// Versioned criteria sets (ARCHITECTURE.md §5.1). Add a new file per version and keep old
// ones, so saved results can say which set they were scored against.

import type { CriteriaSet } from '@/lib/schema';
import { criteriaSet2026_1 } from './2026.1';

/** Every criteria set the app knows, by version. */
export const criteriaSets: Readonly<Record<string, CriteriaSet>> = {
  [criteriaSet2026_1.version]: criteriaSet2026_1,
};

/** The set new assessments are scored against. */
export const currentCriteriaSet: CriteriaSet = criteriaSet2026_1;
