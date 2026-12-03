// Design states for the clickable mockup (issue #3).
// Each screen can be opened in another state with `?state=<key>`, for example
// `/results/impact?state=missing-project`. Each screen's switches go when its ticket shows
// the real conditions: Home and Import did in #18, Project details in #19, the Pillar screens
// in #20, Review in #21, the Scorecard and All criteria in #22; #26 finishes the rest.

export interface ScreenState {
  key: string;
  label: string;
  description: string;
}

export interface ScreenStates {
  /** Stable id used by the pages to look up their states. */
  id: ScreenId;
  name: string;
  path: string;
  states: ScreenState[];
}

export type ScreenId =
  | 'impact'
  | 'methodology'
  | 'pipeline'
  | 'your-data';

const DEFAULT = 'default';

export const screenStates: ScreenStates[] = [
  {
    id: 'impact', name: 'Impact estimate', path: '/results/impact',
    states: [
      { key: DEFAULT, label: 'Factors unsourced', description: 'Sample figures with the warning that factors are not sourced yet.' },
      { key: 'missing-project', label: 'Project details missing', description: 'State or number of units is missing, so impact can’t be estimated.' },
    ],
  },
  {
    id: 'methodology', name: 'Methodology', path: '/methodology',
    states: [
      { key: DEFAULT, label: 'Static content', description: 'No other states: the page has no user data. Factor status pills already show “To source”.' },
    ],
  },
  {
    id: 'pipeline', name: 'Agency pipeline', path: '/pipeline',
    states: [
      { key: DEFAULT, label: 'Mock data', description: 'Example projects with the mock-data banner.' },
      { key: 'no-projects', label: 'No projects', description: 'No projects match the chosen agency.' },
    ],
  },
  {
    id: 'your-data', name: 'Your data stays in this browser', path: '/your-data',
    states: [
      { key: DEFAULT, label: 'Static content', description: 'No other states: the explainer has no user data.' },
    ],
  },
];

export function statesFor(id: ScreenId): ScreenStates {
  const screen = screenStates.find((s) => s.id === id);
  if (!screen) throw new Error(`No states registered for screen "${id}"`);
  return screen;
}

/** Returns the requested state for a screen, or "default" when it is missing or unknown. */
export function pickState(id: ScreenId, requested: string | string[] | undefined): string {
  const value = Array.isArray(requested) ? requested[0] : requested;
  return statesFor(id).states.some((s) => s.key === value) ? (value as string) : DEFAULT;
}

/** Maps a pathname to the screen whose states apply there. */
export function screenForPath(pathname: string): ScreenStates | undefined {
  if (pathname === '/results/impact') return statesFor('impact');
  if (pathname === '/methodology') return statesFor('methodology');
  if (pathname === '/pipeline') return statesFor('pipeline');
  if (pathname === '/your-data') return statesFor('your-data');
  return undefined;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
