# Screen states

Every state each of the 11 screens can be in, beyond the sample data the mockup shows by default (issue #3). Ticket #26 builds them on real data.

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

## Shared pieces

| Piece | Where | Notes |
|---|---|---|
| `Notice` | [`components/Notice.tsx`](../components/Notice.tsx) | Title, text and optional action buttons. Tones: error, warning, success, info. |
| `SaveStatus` | [`components/SaveStatus.tsx`](../components/SaveStatus.tsx) | Autosave indicator: **Saved in this browser** · **Saving…** · **Not saved**. `role="status"` so screen readers hear changes. |
| `BrowserOnlyNote` | [`components/BrowserOnlyNote.tsx`](../components/BrowserOnlyNote.tsx) | Reminder that drafts live only in this browser. Shown on Home under the drafts. |
| Empty state | `.empty-state` | Icon, title, one sentence, then the next action. |
| Field error | `.field-error`, `[aria-invalid="true"]` | Red text under the field, 2px red border. |

## Home (`/`)

| State | What it shows |
|---|---|
| Drafts saved (default) | The drafts table, then the browser-only reminder: "Drafts are saved only in this browser on this device. Clearing browser data, or switching to another browser or device, loses them. Export a JSON file to keep a copy or share it." |
| No drafts yet | Empty state: "No draft assessments yet", with **Start new assessment** and **Import JSON file**. It mentions that clearing browser data removes drafts. |
| Draft problems | Warning "2 drafts need attention". The row for the older-criteria draft gets an amber "Older criteria set (2025.2)" pill and **Update and open**. The row for the unreadable draft gets a red "Can't be read" pill, "Saved data is damaged" and **Delete**. |
| Import worked | Success: "Imported "Sample: Flat Desa Indah"". The new draft is at the top of the table. |
| Import: wrong file type | Error: ""site-photos.zip" isn't an assessment file". Says only exported .json files can be imported. Button: **Choose another file**. |
| Import: fails validation | Error: ""residensi-a.json" couldn't be imported". Says nothing was imported, lists each problem (field or criterion, and what's wrong) and suggests asking the sender to export it again. |
| Import: older criteria set | Warning: the file was made with criteria set 2025.2. Says what updating does (unchanged answers kept, changed and new criteria become not answered, the score may change). Buttons: **Import and update to 2026.1** and **Cancel**. |
| Storage blocked | Error: "This browser is blocking storage, so drafts can't be saved". Explains private windows and site-data settings, and that work is lost when the tab closes unless exported. |
| Storage full | Error: "Browser storage is full, so new changes can't be saved". Export old drafts, then delete them. |

## Project details (`/assess/project`)

| State | What it shows |
|---|---|
| Saved (default) | **Saved in this browser** next to the title. |
| Saving | **Saving…** with a clock icon. |
| Save failed | **Not saved** in red, plus the error "Your latest changes aren't saved", with **Try again** and **Export JSON**. |
| Validation errors | Error summary "5 details need fixing before you go on", linking to each field, and a message under each field. Covers text, select and number fields. Pressing **Next** with errors keeps the user on the page and moves focus to the summary. (In the mockup, Next just reloads this state.) |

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

| State | What it shows |
|---|---|
| Partly answered (default) | Unanswered criteria have an amber "Not answered" pill. The side panel says how many are left, and that they score 0 and can be answered later from Review. |
| Not started | Every criterion "Not answered", score 0%, "Nothing answered yet". |
| All answered | Every criterion has a points pill. The "not answered" callout is gone. |
| Saving / Save failed | Same as Project details. |

## Review (`/assess/review`)

| State | What it shows |
|---|---|
| Gaps (default) | Amber callout listing each unanswered criterion with **Answer now**. **See results** still works. |
| Complete | Success: "All 19 criteria answered". |
| Nothing answered | Warning: "No criteria answered yet". Results would all be 0%. Link to start with Passive architecture. |
| Project details missing | Error: "Results can't be worked out yet: state and number of units are missing", with **Add project details**. Missing values show a red "Missing" pill. **See results** is disabled, with the reason under it. |

## Scorecard (`/results`)

| State | What it shows |
|---|---|
| Results with gaps (default) | Warning: "4 of 19 criteria not answered, so this score may be too low". Says unanswered criteria score 0 and how many points answering them could add. |
| Complete | No warning. The score card says all criteria were answered. |
| Draft can't be read | Error: "This draft can't be read, so there are no results to show", with **Back to Assessments** and **Import JSON file**. No scores are shown. |

## Impact estimate (`/results/impact`)

| State | What it shows |
|---|---|
| Factors unsourced (default) | Warning: "Sample figures: the factors behind this estimate are not sourced yet". Says the values are placeholders marked "To source", not to quote them, and links to the factor register. A note under the cards says the estimate uses answered criteria only. |
| Project details missing | Error: "Impact can't be estimated: state and number of units are missing", with **Add project details**. The cards are replaced by "No estimate yet". |

Once every factor is sourced, the warning goes away and the factor table shows each source and effective date (#8, #23).

## Methodology (`/methodology`)

There are no other states. The page has no user data, and its factor register already shows each factor's status ("To source", "To confirm", "Draft").

## Agency pipeline (`/pipeline`)

| State | What it shows |
|---|---|
| Mock data (default) | Example projects with the "Mock data" banner. |
| No projects | Empty table for the chosen agency: "No SPNB projects screened yet", with **Show all agencies**. Average score shows "–" instead of 0%. |
