// English UI text for the app shell, the step bar and the shared components (issue #17).
// One catalog per language, with the same keys, so Bahasa Malaysia can be added later
// (ARCHITECTURE.md §8). Each screen moves its own text here when its ticket wires it up
// (#18–#25). Placeholders in braces, such as {n}, are filled in with format().

export const en = {
  meta: {
    title: 'GreenAfford Criteria Checker (mockup)',
    description: 'Clickable UI mockup of the GreenAfford Criteria Checker. Sample data only.',
  },
  shell: {
    skipLink: 'Skip to main content',
    mockBanner: 'Clickable mockup · sample data only · nothing is saved ·',
    mockBannerLink: 'All screen states',
    brandName: 'GreenAfford',
    brandSub: 'Criteria Checker · MVP',
    menu: 'Menu',
    mainNav: 'Main',
    navAssessments: 'Assessments',
    navPipeline: 'Agency pipeline',
    navMethodology: 'Methodology',
  },
  stepper: {
    nav: 'Assessment steps',
    project: 'Project',
    review: 'Review',
    /** A step's accessible name: number, label and progress, e.g. "2 · Passive, partly answered". */
    stepName: '{n} · {label}, {status}',
    stepNameCurrent: '{n} · {label}, {status}, current step',
    done: 'done',
    inProgress: 'partly answered',
    notStarted: 'not started',
  },
  stateBar: {
    nav: 'Design states for this screen',
    label: 'Mockup states:',
  },
  saveStatus: {
    saved: 'Saved in this browser',
    saving: 'Saving…',
    failed: 'Not saved',
  },
  browserOnlyNote: {
    title: 'Drafts are saved only in this browser on this device.',
    body: 'Clearing browser data, or switching to another browser or device, loses them. Export a JSON file to keep a copy or share it.',
    link: 'How your data is kept',
  },
  resultsHeader: {
    title: 'Pre-screening results',
    editAnswers: 'Edit answers',
    exportJson: 'Export JSON',
    views: 'Results views',
    scorecard: 'Scorecard',
    impact: 'Impact estimate',
    projectLine: '{name} · {agency} · {units} units · {state}',
  },
  progressBar: {
    /** Accessible name of a progress bar when the caller gives none. */
    defaultLabel: 'Progress',
  },
} as const;

/** A catalog's shape: the same sections and keys as English, with any wording. */
export type Messages = { readonly [S in keyof typeof en]: { readonly [K in keyof (typeof en)[S]]: string } };
