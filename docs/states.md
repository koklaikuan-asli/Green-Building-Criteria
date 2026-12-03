# Screen states

Every state each screen can be in, beyond the sample data the mockup shows by default (issue #3), plus the screens and dialogs the first mockup left out (issue #5): the import flow, confirm dialogs, the all-criteria view and the data explainer. Tickets #18–#26 built them on real data; the Agency pipeline stays mock data in the MVP, so its "No projects" state is still a `?state=` switch.

**See them:** open [`/states`](https://green-building-criteria.vercel.app/states) for a list with links, or use the **Mockup states** bar under the site header on any screen. A state is a query parameter, for example `/?state=empty`. The switches live in [`lib/mockStates.ts`](../lib/mockStates.ts) and exist only in the mockup.

GACC has no server (ARCHITECTURE.md, ADR-01), so there are no loading, network or offline states. Errors come from browser storage and from imported files.

## Rules for messages

1. **Say what went wrong, then what to do next.** The title names the problem in plain words. The text, a list or a button gives the next step. Never just "Something went wrong".
2. **Name the thing.** Quote the file name, the criterion ID or the field.
3. **Say what happened to the user's work.** For example "nothing was imported", "your latest changes aren't saved", "the file itself is not changed".
4. **Pick the tone by consequence:**

   | Tone | Use for | Component |
   |---|---|---|
   | Error (red) | Something failed, or work is at risk | `<Notice tone="error">`, `role="alert"` |
   | Warning (amber) | Work can go on, but the result is weaker or will change | `<Notice tone="warning">` |
   | Success (green) | A finished action, such as an import | `<Notice tone="success">` |
   | Info (green callout) | Reassurance and reminders | `.tint` callout |

5. **Errors on a form** appear twice: an error summary at the top that links to each field, and a message under the field. Each invalid field gets `aria-invalid="true"` and `aria-describedby` pointing at its message.
6. **A blocked action** stays visible, shown as disabled (`aria-disabled="true"`), with the reason right next to it and a link to fix it.
7. **Confirm before losing work, and only then.** Deleting a draft, discarding a new one, and leaving a page whose changes aren't saved each ask first. The title is the question ("Delete "…"?"). The text says what is lost, that it can't be undone, and how to keep a copy. Buttons say what they do ("Delete draft", never "OK"). The safe choice comes first and has focus when the dialog opens; the destructive one is red and last. Autosaved changes need no "discard changes" prompt.

## Shared pieces

| Piece | Where | Notes |
|---|---|---|
| `Notice` | [`components/Notice.tsx`](../components/Notice.tsx) | Title, text and optional action buttons. Tones: error, warning, success, info. |
| `SaveStatus` | [`components/SaveStatus.tsx`](../components/SaveStatus.tsx) | Autosave indicator: **Saved in this browser** · **Saving…** · **Not saved**. `role="status"` so screen readers hear changes. |
| `BrowserOnlyNote` | [`components/BrowserOnlyNote.tsx`](../components/BrowserOnlyNote.tsx) | Reminder that drafts live only in this browser. Shown on Home under the drafts. Links to the explainer (`/your-data`). |
| `ConfirmDialog` | [`components/ConfirmDialog.tsx`](../components/ConfirmDialog.tsx) | Modal `<dialog>` opened with `showModal()`: focus is trapped, Escape cancels, focus starts on the action marked `data-autofocus`. On screens with real data it calls `onClose`; on mockup screens each dialog is a screen state. |
| Danger button | `.btn-danger` | Red button for the destructive choice in a confirm dialog. Nowhere else. |
| Empty state | `.empty-state` | Icon, title, one sentence, then the next action. |
| Field error | `.field-error`, `[aria-invalid="true"]` | Red text under the field, 2px red border. |

## Home (`/`)

Home shows the drafts saved in this browser (#18), so these states come from real conditions, not `?state=` switches. Each draft opens at its first unfinished step (`/assess/<step>?draft=<id>`), or at Results (`/results?draft=<id>`) once project details and every pillar are done. **Update and open** updates an older draft to the current criteria set the same way an import does (#14). "Storage full" shows when starting, updating or deleting a draft fails because storage is full.

| State | What it shows |
|---|---|
| Drafts saved (default) | The drafts table, then the browser-only reminder: "Drafts are saved only in this browser on this device. Clearing browser data, or switching to another browser or device, loses them. Export a JSON file to keep a copy or share it." |
| No drafts yet | Empty state: "No draft assessments yet", with **Start new assessment** and **Import JSON file**. It mentions that clearing browser data removes drafts. |
| Draft problems | Warning "2 drafts need attention". The row for the older-criteria draft gets an amber "Older criteria set (2025.2)" pill and **Update and open**. The row for the unreadable draft gets a red "Can't be read" pill, "Saved data is damaged" and **Delete**. |
| Import worked | Success: "Imported "Sample: Flat Desa Indah"". The new draft is at the top of the table. |
| Delete draft | Each draft has **Delete** next to its main action. Dialog: "Delete "Sample: Residensi Block A"?" Says the draft and its answers are removed from this browser, it can't be undone and GACC keeps no other copy. Buttons: **Cancel** (focused), **Export JSON first**, **Delete draft** (red). |
| Delete damaged draft | From **Delete** on the "Can't be read" draft. Dialog: "Delete the draft that can't be read?" Says it can't be opened or exported, deleting can't be undone, and an earlier JSON export can be imported afterwards. Buttons: **Cancel** (focused), **Delete draft** (red). |
| Storage blocked | Error: "This browser is blocking storage, so drafts can't be saved". Explains private windows and site-data settings, and that work is lost when the tab closes unless exported. |
| Storage full | Error: "Browser storage is full, so new changes can't be saved". Export old drafts, then delete them. |

The import errors that #3 put on Home are now steps of the import flow below (issue #5). **Import JSON file** on Home, the Scorecard and the explainer opens `/import`.

## Import JSON file (`/import`)

Works end to end since #18: choosing a file checks it straight away, and importing saves the draft and goes to Home with `?imported=<id>`. If saving fails, the preview stays with a storage error, so the user can try again.

Two steps: **Choose file**, then **Check and import**. The file is read in the browser and validated with Zod before anything is saved; nothing is uploaded.

| State | What it shows |
|---|---|
| Choose file (default) | File picker for .json files, with "Or drop the file on this box. Only files exported from GACC can be imported." A file can also be dropped on the box (#26): it is checked the same way, and the box turns green while a file is over it. Only the first file counts. **Cancel** goes back to Assessments. |
| Wrong file type | Error: ""site-photos.zip" isn't an assessment file". Says nothing was imported and only exported .json files work. The picker gets a red border; the user chooses again. |
| Fails validation | Error: ""residensi-a.json" couldn't be imported". Says nothing was imported, lists each problem (field or criterion, and what's wrong) and suggests asking the sender to export it again. |
| Preview | The file's project name, agency, state, units, criteria answered, criteria set and export date, so the user can check it's the right file. Says it's added as a new draft and nothing else changes. Buttons: **Choose another file**, **Import draft**. Importing goes to Home, "Import worked". |
| Older criteria set | Preview with the set shown as an amber "2025.2 (older)" pill, and a warning saying what updating does (unchanged answers kept, changed and new criteria become not answered, the score may change, the file isn't changed). Button: **Import and update to 2026.1**. |
| Already saved here | Preview with a warning that this assessment is already in this browser, comparing the last-edited and export dates. Buttons: **Replace my copy** (the warning says it overwrites the answers saved here) and **Import as a copy** (primary, keeps both). |

In the error states the file input's `aria-describedby` points at the error notice as well as the hint, so screen readers hear the error with the field.

## Project details (`/assess/project`)

Works with real drafts since #19, so these states come from real conditions, not `?state=` switches. The page opens the draft named by `?draft=<id>`; **Start new assessment** on Home adds `&new=1`, so **Cancel** can offer to discard it. Every change is saved to the draft as the user types, out-of-range numbers included, so nothing typed is lost; a cleared field is removed. **Next** checks the full project schema (#6) and, if it passes and the draft is saved, opens Passive architecture for the same draft. **Cancel** on a draft that isn't new saves it and goes to Assessments.

| State | What it shows |
|---|---|
| Can't open | No `?draft=`, a draft that isn't in this browser, a damaged draft, or storage blocked: a notice saying which, with **Go to Assessments**. |
| Saved (default) | **Saved in this browser** next to the title. |
| Saving | **Saving…** with a clock icon. |
| Save failed | **Not saved** in red, plus the error "Your latest changes aren't saved", with **Try again** and **Export JSON**. |
| Validation errors | Error summary "N details need fixing before you go on" ("1 detail needs fixing…" for one), linking to each field, and a message under each field. Covers text, select and number fields. Pressing **Next** with errors keeps the user on the page and moves focus to the summary. After that, a message clears as soon as its field is fixed. Before Next, a field shows its message once the user leaves it. |
| Discard new assessment | **Cancel** on an assessment that was just started. Dialog: "Discard this new assessment?" Says it's removed from this browser with the details entered, and can't be undone. Buttons: **Keep editing** (focused), **Keep as a draft**, **Discard** (red). |
| Leave with unsaved changes | Saving has failed and the user tries to leave. Asks on **Cancel** (#19) and, since #26, on any link that leaves the page: the step bar, the main menu and the logo (`components/LeaveGuard.tsx`). **Leave and lose changes** goes where that link pointed. While saving has failed, **Next** stays on the page. Dialog: "Leave without saving your latest changes?" Says changes since the last save are lost if they leave. Buttons: **Stay on this page** (focused), **Export JSON**, **Leave and lose changes** (red). Closing or reloading the tab shows the browser's own "Leave site?" prompt instead. The Pillar screens ask the same way (#26). Once **Try again** saves, links leave without asking. |

Validation rules (the wording to use):

| Field | Rule | Message |
|---|---|---|
| Project name | Required | Enter a project name |
| Agency | Required | Choose the agency running the project |
| State | Required | Choose the state the project is in |
| Number of units | Required, whole number 1–20,000 | Enter a whole number of units from 1 to 20,000 |
| Main unit type | Required | Choose the main unit type |
| Typical floor area | Required, 20–300 m² | Enter a floor area from 20 to 300 m² |
| Average household size | Optional, 1–15 | Enter a household size from 1 to 15 |
| Development stage | Optional | – |

The ranges are draft limits for catching typos. Confirm them with the criteria and factor configs (#7, #8).

## Pillar screens (`/assess/passive`, `energy`, `water`, `materials`)

Work with real drafts since #20, so these states come from real conditions, not `?state=` switches. Each screen opens the draft named by `?draft=<id>` and shows the pillar's criteria from the draft's criteria set (`config/criteria`, #7), each with its GBI / GreenRE source. Yes/no and select criteria are toggle buttons (`aria-pressed` on the chosen one); a number criterion is a number input, where blank clears the answer and a negative number isn't saved. Each answer is saved to the draft at once (#9). The side panel's pillar score comes from the scoring engine (#10). Back and Next keep `?draft=`.

| State | What it shows |
|---|---|
| Can't open | Same as Project details, under the pillar's name. |
| Partly answered | Unanswered criteria have an amber "Not answered" pill. The side panel says how many are left, and that they score 0 and can be answered later from Review. |
| Not started | Every criterion "Not answered", score 0%, "Nothing answered yet". |
| All answered | Every criterion has a points pill. The "not answered" callout is gone. |
| Saving / Save failed | Same as Project details, with "Your latest answer isn't saved". Leaving while saving has failed asks first: Back, Next, the step bar and the main menu open "Leave without saving your latest changes?" (#26). |

## Review (`/assess/review`)

Works with real drafts since #21, so these states come from real conditions, not `?state=` switches. Review opens the draft named by `?draft=<id>`. Gaps and each pillar's answered count come from the progress helpers (#9); an answer that doesn't fit its criterion counts as a gap. Each pillar's score comes from the scoring engine (#10). **Answer now** opens the criterion's pillar at that criterion (`/assess/<pillar>?draft=<id>#<criterion>`), scrolled into view and focused. **Export answers as JSON** downloads the draft as an export file (#14). Under the buttons, a note names the criteria set the draft was answered against.

| State | What it shows |
|---|---|
| Can't open | Same as Project details, under "Review your answers". |
| Gaps | Amber callout listing each unanswered criterion with **Answer now**. **See results** still works: unanswered criteria score 0. |
| Complete | Success: "All 19 criteria answered". |
| Nothing answered | Warning: "No criteria answered yet". Results would all be 0%. Link to start with the first pillar. |
| Project details missing | Error: "Results can't be worked out yet: N project details are missing or need fixing" (any detail that fails the project schema), with **Add project details**. In the summary a missing value shows a red "Missing" pill, and an out-of-range one shows its value with "Needs fixing". **See results** is disabled, with the reason under it. |

## Scorecard (`/results`)

Works with real drafts since #22, so these states come from real conditions, not `?state=` switches. The Scorecard opens the draft named by `?draft=<id>` and shows its result (#13): the overall score and band, the band scale (sized from the set's band thresholds), each pillar's points and score, and the five largest gains (the rest are on All criteria). Under the score it shows the pillar weights, the disclaimer "Indicative pre-screening only. This is not a GBI Malaysia or GreenRE rating." and the criteria set and factor set versions. **Export JSON** in the header records both versions in the file (`factorSetVersion`, docs/export-format.md). Band pills and the score marker pass the contrast check (`scripts/check-contrast.mjs`); the marker has a light outline so it shows on the dark Strong band.

| State | What it shows |
|---|---|
| Results with gaps | Warning: "N of 19 criteria not answered, so this score may be too low". Says unanswered criteria score 0 and how many points answering them could add, with **Answer the missing criteria** (Review). |
| Complete | No warning. The score card says all criteria were answered. |
| Can't open | Same as Project details (no draft, not in this browser, damaged, storage blocked), under "Pre-screening results". |
| Unknown criteria set | Error: "Results can't be worked out for this draft", naming the criteria set it was answered against that this version of GACC doesn't have. |

## All criteria (`/results/criteria`)

Works with real drafts since #22 (`?draft=<id>`), from the same result as the Scorecard. Opened from **Show all 19 criteria** on the Scorecard. One card per pillar (points earned, available and weight), then each criterion: ID and title, answer, points, and the overall gain if maxed. Each row links to the criterion on its Pillar screen (**Answer** or **Change**). On phones the tables become card lists.

| State | What it shows |
|---|---|
| With gaps | Warning: "N of 19 criteria not answered", saying they score 0 so the score may be too low, with **Answer the missing criteria**. Unanswered criteria show an amber "Not answered" pill. |
| Complete | No warning. Criteria already at full points show "–" for gain. |
| Can't open / Unknown criteria set | Same as the Scorecard, under "All criteria". |

## Impact estimate (`/results/impact`)

Works with real drafts since #23 (`?draft=<id>`), from the same result as the Scorecard (#13). Five figures with a low to high range, from the impact estimate (#11): electricity saved, bill savings (electricity and water together), utility cost reduction, carbon avoided and water saved. **Per household** / **Whole project** switches between the estimate's two scopes; whole-project electricity is shown in MWh once it reaches 10,000 kWh. Amounts keep three significant figures and percentages are whole numbers, since these are ranges, not exact figures (ADR-04). The range bar under each figure places the low end and central value with the high end at 80%, and is left out when the range is 0. The Assumptions table lists each factor used: its name, the value used ("Not sourced yet" for a placeholder), source and effective date, and status pill (To source red, To confirm and Draft amber, Confirmed green). A note says how many criteria are not answered and add no savings, then the disclaimer and the factor set version. **Export JSON** records the factor set version.

| State | What it shows |
|---|---|
| Factors unsourced | Warning: "Sample figures: the factors behind this estimate are not sourced yet", while any factor used is "To source". Says not to quote the figures and links to the factor register. Every factor in set 2026.1 is still to source (#8), so this shows for now and the figures are 0. |
| Factors unconfirmed | Warning: "N of M factors behind this estimate aren't confirmed yet", while none is "To source" but some are "To confirm" or "Draft". |
| All factors confirmed | No warning. |
| Project details missing | Error: "Impact can't be estimated yet", naming the missing details (state, number of units, unit type, or a household size out of range), with **Add project details**. The cards are replaced by "No estimate yet", there is no scope switch, and the Assumptions card says the factors are listed once the details are added. |
| Can't open | Same as Project details (no draft, not in this browser, damaged, storage blocked), under "Impact estimate". |
| Unknown criteria set | Same as the Scorecard. |

## Methodology (`/methodology`)

Built on the real config since #24, so it has no `?state=` switch. The page has no user data: every table is read from the current criteria set (`config/criteria`, #7) and factor set (`config/factors`, #8), so changing a weight, a band threshold or a factor in config changes this page.

| Section | What it shows |
|---|---|
| How the score works | The scoring steps, then the pillar weights and the band ranges from the criteria set. While the set is a draft, each weight and range has "(draft)" and a note says they need stakeholder sign-off. |
| How impact is estimated | Which pillars save energy or water (those with a criterion in the factor set's saving table), the formulas from ARCHITECTURE.md §5.3, and how block tariffs and water savings work. |
| Factor register | Every factor in the factor set: name, value, source, effective date and status pill (To source red, To confirm and Draft amber, Confirmed green). A "To source" factor shows "Not sourced yet" instead of its placeholder value; the saving table shows how many entries and criteria it has. Every factor in set 2026.1 is still to source (#8). |
| Versions and limits | The criteria set version and number of criteria, and the factor set version and number of factors, each with an amber "Draft" pill while it is a draft. A factor set is a draft until every factor in it is confirmed. |

## Agency pipeline (`/pipeline`)

Reads its projects through the `PipelineRepository` (#16) since #25, and stays mock data in the MVP (goal G4). The agency filter, the four summary figures (projects screened, housing units, average score, good or better), the projects table and the projects-by-stage chart all come from `lib/pipeline` (`filterByAgency`, `summarize`, `countByStage`, `bandOf`); the screen imports no mock data itself. Band pills use the Scorecard's colours. The stage chart is a list: each stage and its count are text, and the bars are hidden from screen readers since they only repeat the counts. If the repository can't be read, an error says "The pipeline projects couldn't be loaded" with "Reload the page to try again".

The mock data has projects for every agency, so the empty state can't happen with it. The **No projects** `?state=` switch stays as a design state until a real data source can show it: it gives the screen a repository without SPNB's projects (`lib/pipeline/mockStates.ts`), so the screen shows the empty state from its real filter and figures, not from faked rows.

| State | What it shows |
|---|---|
| Mock data (default) | Example projects with the "Mock data" banner. |
| No projects | Opens on SPNB, which has no projects: "No SPNB projects screened yet", with **Show all agencies** (focus moves to **All agencies**). Average score shows "–" instead of 0%, and every stage counts 0. |

## Your data stays in this browser (`/your-data`)

The explainer, linked from the Home intro, the browser-only reminder and the import page. No other states: it has no user data. Sections:

1. **Where your work is kept**: what is saved (project details, answers, criteria set) and that it doesn't leave the browser unless exported.
2. **What removes your drafts**: clearing site data, closing a private window, another browser, profile or device, a browser reset or clean-up tool, and Safari removing data for sites not visited in 7 days of use. A full storage stops saving.
3. **If your drafts are gone**: Home shows "No draft assessments yet"; GACC can't recover them; import an exported file, which holds only what was there at export.
4. **Keep a copy**: export after changes and keep the file somewhere backed up.
5. **Move or share an assessment**: export, send, import. Each import is its own copy.
6. **Shared computers**: anyone on the same browser profile can open your drafts.
