// Design states for the clickable mockup (issue #3).
// Each screen can be opened in another state with `?state=<key>`, for example
// `/?state=empty`. Ticket #26 replaces these switches with the real conditions.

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
  | 'home'
  | 'import'
  | 'project'
  | 'pillar'
  | 'review'
  | 'scorecard'
  | 'criteria'
  | 'impact'
  | 'methodology'
  | 'pipeline'
  | 'your-data';

const DEFAULT = 'default';

const save: ScreenState[] = [
  { key: 'saving', label: 'Saving', description: 'An answer was just changed and is being written to browser storage.' },
  { key: 'save-failed', label: 'Save failed', description: 'Browser storage is full or blocked, so the latest change is not saved.' },
];

export const screenStates: ScreenStates[] = [
  {
    id: 'home', name: 'Home', path: '/',
    states: [
      { key: DEFAULT, label: 'Drafts saved', description: 'Three drafts, plus the reminder that drafts live only in this browser.' },
      { key: 'empty', label: 'No drafts yet', description: 'First visit, or browser data was cleared.' },
      { key: 'draft-problems', label: 'Draft problems', description: 'One draft made with an older criteria set, one that can’t be read.' },
      { key: 'import-success', label: 'Import worked', description: 'A JSON file was imported and added to the drafts (the end of the import flow).' },
      { key: 'delete-draft', label: 'Delete draft', description: 'Delete was pressed on a draft: confirm dialog.' },
      { key: 'delete-unreadable', label: 'Delete damaged draft', description: 'Delete was pressed on the draft that can’t be read: confirm dialog.' },
      { key: 'storage-blocked', label: 'Storage blocked', description: 'The browser blocks storage, for example in private browsing.' },
      { key: 'storage-full', label: 'Storage full', description: 'Browser storage for this site is full.' },
    ],
  },
  {
    id: 'import', name: 'Import JSON file', path: '/import',
    states: [
      { key: DEFAULT, label: 'Choose file', description: 'Step 1: pick a .json file exported from GACC.' },
      { key: 'wrong-type', label: 'Wrong file type', description: 'The chosen file is not a .json file.' },
      { key: 'invalid', label: 'Fails validation', description: 'The file is JSON but not a valid GACC assessment.' },
      { key: 'preview', label: 'Preview', description: 'Step 2: the file is valid; check what it contains, then import.' },
      { key: 'old-version', label: 'Older criteria set', description: 'Preview of a file made with an older criteria set; importing updates it.' },
      { key: 'already-saved', label: 'Already saved here', description: 'Preview of a file whose assessment is already in this browser.' },
    ],
  },
  {
    id: 'project', name: 'Project details', path: '/assess/project',
    states: [
      { key: DEFAULT, label: 'Saved', description: 'Blank form with the autosave indicator.' },
      ...save,
      { key: 'validation', label: 'Validation errors', description: 'Next was pressed with required fields missing or numbers out of range.' },
      { key: 'discard-new', label: 'Discard new assessment', description: 'Cancel was pressed on a new assessment: confirm dialog.' },
      { key: 'leave-unsaved', label: 'Leave with unsaved changes', description: 'Saving failed and the user tries to leave: confirm dialog.' },
    ],
  },
  {
    id: 'pillar', name: 'Pillar screens (all four)', path: '/assess/passive',
    states: [
      { key: DEFAULT, label: 'Partly answered', description: 'Some criteria answered, one not answered.' },
      { key: 'not-started', label: 'Not started', description: 'No criteria answered yet.' },
      { key: 'complete', label: 'All answered', description: 'Every criterion in the pillar is answered.' },
      ...save,
    ],
  },
  {
    id: 'review', name: 'Review', path: '/assess/review',
    states: [
      { key: DEFAULT, label: 'Gaps', description: 'Four criteria not answered; results can still be shown.' },
      { key: 'complete', label: 'Complete', description: 'Every criterion answered and project details filled in.' },
      { key: 'nothing-answered', label: 'Nothing answered', description: 'Project details filled in but no criteria answered.' },
      { key: 'project-incomplete', label: 'Project details missing', description: 'Required project details are missing, so results can’t be worked out.' },
    ],
  },
  {
    id: 'scorecard', name: 'Scorecard', path: '/results',
    states: [
      { key: DEFAULT, label: 'Results with gaps', description: 'Four criteria not answered and scored 0.' },
      { key: 'complete', label: 'Complete', description: 'Every criterion answered.' },
      { key: 'unreadable', label: 'Draft can’t be read', description: 'The saved draft is damaged, so there are no results to show.' },
    ],
  },
  {
    id: 'criteria', name: 'All criteria', path: '/results/criteria',
    states: [
      { key: DEFAULT, label: 'With gaps', description: 'Opened from “Show all 19 criteria” on the Scorecard; four criteria not answered.' },
      { key: 'complete', label: 'Complete', description: 'Every criterion answered.' },
    ],
  },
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
  if (pathname === '/') return statesFor('home');
  if (pathname === '/import') return statesFor('import');
  if (pathname === '/assess/project') return statesFor('project');
  if (pathname === '/assess/review') return statesFor('review');
  if (/^\/assess\/(passive|energy|water|materials)$/.test(pathname)) return statesFor('pillar');
  if (pathname === '/results') return statesFor('scorecard');
  if (pathname === '/results/criteria') return statesFor('criteria');
  if (pathname === '/results/impact') return statesFor('impact');
  if (pathname === '/methodology') return statesFor('methodology');
  if (pathname === '/pipeline') return statesFor('pipeline');
  if (pathname === '/your-data') return statesFor('your-data');
  return undefined;
}

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
