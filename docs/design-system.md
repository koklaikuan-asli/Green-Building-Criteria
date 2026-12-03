# GACC design system

Everything the screens are built from: colour, type, spacing, components and icons. The code lives in [`app/globals.css`](../app/globals.css) (tokens at the top, then components, then a few utilities) and [`components/Icons.tsx`](../components/Icons.tsx).

**Approach:** plain CSS with design tokens as CSS custom properties. No Tailwind. See ARCHITECTURE.md, ADR-06.

## Rules

1. **Use tokens, never raw values.** No hex colours or one-off font sizes in components. If a value is missing, add a token here and in `globals.css`.
2. **Use component classes, not inline styles.** The only inline styles allowed are data-driven ones, such as a bar's `width: 57%` or a marker's `left`.
3. **Check contrast when you change a colour:** `npm run check:contrast`. It reads the tokens from `globals.css` and fails if any pair drops below WCAG 2.1 AA. When you add a new text-on-background combination, add it to the list in [`scripts/check-contrast.mjs`](../scripts/check-contrast.mjs).
4. **Real elements:** `<button>` for actions, `<a>`/`<Link>` for navigation, `<label>` for every input, `aria-pressed` on toggles. Touch targets at least 44px (`--tap`).

## Colour

### Neutrals

| Token | Value | Use |
|---|---|---|
| `--ink` | `#16211B` | Headings, strong text |
| `--body` | `#3B4741` | Body text |
| `--muted` | `#55615A` | Secondary text, labels, table headers |
| `--bg` | `#F5F7F4` | Page background |
| `--surface` | `#FFFFFF` | Cards, inputs |
| `--line` | `#DDE3DE` | Card and table borders |
| `--line-soft` | `#EDF0EC` | Row dividers |
| `--track` | `#E3E8E4` | Empty part of bars, segmented control |
| `--field-line` | `#7F8C85` | Input, option and chip borders |
| `--code-bg` | `#F2F5F1` | Formula block |

### Brand green

| Token | Value | Use |
|---|---|---|
| `--green` | `#1E6B47` | Primary buttons, links, selected state, brand icons |
| `--green-dark` | `#14492F` | Hover, text on green tint |
| `--green-tint` | `#E6F1EA` | Info callouts, active nav, done step, green pill |
| `--green-line` | `#B9CFC0` | Secondary button border |
| `--green-soft` | `#9FC9AE` | Range fill, Good band |

### Warning and danger

| Token | Value | Use |
|---|---|---|
| `--amber-ink` | `#6B3A0B` | Warning text and icons |
| `--amber-muted` | `#6B5A45` | Secondary text in warning callouts |
| `--amber-bg` | `#FBEFD9` | Amber pill |
| `--amber-box` | `#FFFBF3` | Warning notice and callout background |
| `--amber-line` | `#EBCB97` | Warning border |
| `--amber-divider` | `#F1DFC0` | Row dividers in warning callouts |
| `--red-ink` | `#7A2617` | Red pill text |
| `--red-bg` | `#FBE6E1` | Red pill background |
| `--red-box` | `#FFF6F3` | Error notice background |
| `--red-line` | `#E3A99C` | Error notice border |
| `--red-ink-dark` | `#5C1A0F` | Danger button hover |

### Score bands

| Band | Score | Pill class | Bar fill token |
|---|---|---|---|
| Not ready | 0–39% | `pill pill-red` | `--band-not-ready` `#E9C3BA` |
| Emerging | 40–59% | `pill pill-amber` | `--band-emerging` `#F1D49C` |
| Good | 60–79% | `pill pill-green` | `--band-good` (`--green-soft`) |
| Strong | 80–100% | `pill pill-strong` | `--band-strong` (`--green`) |

Band thresholds are drafts (ARCHITECTURE.md Q3); they will move to the criteria config (#7). The colours stay here.

### Other

| Token | Value | Use |
|---|---|---|
| `--text-inverse` | `#FFFFFF` | Text on green or ink |
| `--focus` | `#1A5FB4` | Keyboard focus ring (3px, 2px offset), on every focusable element |

## Contrast

`npm run check:contrast` checks 36 pairs. All pass WCAG 2.1 AA as of this version:

- Text pairs need 4.5:1. The lowest is `--green` on `--green-tint` at 5.58:1.
- Borders, icons and the focus ring need 3:1. Input borders (`--field-line`) are 3.50:1 on white and 3.25:1 on the page background.

## Type

Fonts are loaded in `app/layout.tsx` with `next/font`: **Inter** for body text (`--font-body`), **Space Grotesk** for headings and big numbers (`--font-heading`).

| Token | Size | Class | Use |
|---|---|---|---|
| `--fs-display` | 40px (32px on phones) | `.hero-title` | Home hero, Space Grotesk 700 |
| `--fs-h1` | 34px (28px on phones) | `.title` | Page titles (h1), Space Grotesk 700 |
| `--fs-h2` | 22px | `.section-title` | Section titles (h2), Space Grotesk 600 |
| `--fs-xl` | 17px | `.card-title`, `.lead-lg` | Card titles (h2/h3), large lead |
| `--fs-lg` | 16px | `.subheading`, `.lead` | Side-panel headings, page intro |
| `--fs-base` | 15px | `.fs-base`, table cells, buttons | Emphasised body |
| `--fs-md` | 14px | `.text`, `.eyebrow`, labels | Body text in cards |
| `--fs-sm` | 13px | `.small`, pills, table headers | Small print |
| `--fs-xs` | 12px | `.criterion-id`, `.criterion-source`, band labels | Smallest text |

Big numbers use `.stat` plus a size: `.stat-sm` 36px (KPI and impact cards), `.stat-md` 40px (Review completeness), `.stat-lg` 48px (pillar score), `.stat-xl` 72px (overall score).

Other text classes: `.muted`, `.ink`, `.positive` (bold green, for gains), `.amber-muted`, `.list` (indented list), `.list-plain` (no bullets), `.sr-only`.

## Spacing, radius, shadow

**Spacing** is a 4px grid: `--space-1` 4, `--space-2` 8, `--space-3` 12, `--space-4` 16, `--space-5` 20, `--space-6` 24, `--space-7` 28, `--space-8` 32, `--space-10` 40, `--space-16` 64. Gap utilities: `.gap-4`, `.gap-8`, `.gap-12`, `.gap-16`, `.gap-24`.

**Page rhythm:** `main.wrap` has 28px between sections; `.page-tight` 24px (results, pipeline), `.page-roomy` 40px (home). The page is at most 1200px wide (`--page-max`), with 32px side padding (16px on phones).

**Radius:** `--radius-sm` 8 (nav links), `--radius-md` 10 (buttons, inputs, options), `--radius-lg` 12 (notices, segmented control), `--radius-xl` 16 (cards, callouts), `--radius-full` (pills, chips, bars, steps).

**Shadow:** `--shadow-sm`, used only for the selected segment of a segmented control. Surfaces are separated by borders, not shadows.

## Layout

| Class | What it does |
|---|---|
| `.wrap` | Centred page column |
| `.stack` / `.row` | Vertical flex / wrapping horizontal flex |
| `.split` + `.split-main` + `.split-side` | Main column with a side panel; the side panel drops below on narrow screens. `.split-side-wide` makes the panel 340px (Scorecard overall score). |
| `.half` | Two equal columns that stack on narrow screens |
| `.grid-auto` / `.grid-cards` | Auto-fit card grids (min 220px / 240px per card) |
| `.layout-toc` + `.toc` + `.toc-content` | Page with an "On this page" menu (Methodology) |

## Components

Shared components in `components/ui/` render these classes, so screens use the component rather than writing the classes by hand: `Button` and `ButtonLink`, `Card`, `Badge`, `ProgressBar`, `FormField` (with `fieldProps()`), `Callout` and `DataTable`. The shell, the step bar and the shared components read their text from the English message catalog in `lib/i18n/` (issue #17).

| Component | Classes | Notes |
|---|---|---|
| Primary button | `btn btn-primary` (`Button` / `ButtonLink variant="primary"`) | One per view, for the main next step. 48px tall. |
| Secondary button | `btn btn-secondary` (`Button` / `ButtonLink`, the default) | Other actions. Add `btn-sm` for 44px compact buttons. |
| Danger button | `btn btn-danger` (`variant="danger"`) | Only for the destructive choice in a confirm dialog (Delete draft, Discard). White on `--red-ink`. |
| Text link button | `link-btn` (`link-flush` to align with text) | Row actions such as Edit, Answer now. 44px tap height. |
| Step bar | `stepper` with `.done` (every criterion answered), `.started` (partly answered) and `aria-current="step"` | `components/Stepper.tsx`, given the draft. Status comes from `stepsOf()` in `lib/assessment/`, which uses `progressOf()`. Each step's accessible name says its status, e.g. "2 · Passive, partly answered". |
| Skip link | `skip-link`, targets `#content` (`content-target`) in `app/layout.tsx` | First tab stop on every page; hidden until focused |
| Main nav | `site-header`, `nav` with `aria-current="page"`; `nav-toggle` Menu button on phones | `components/SiteHeader.tsx` |
| Tabs | `tabs` with `aria-current="page"` | Results views |
| Card | `card` (+ `card-lg` 28px, `card-compact` 20px, `card-flush` 0 padding); `Card` with `padding` | 16px radius, 1px border |
| Status badge | `pill` + `pill-green` / `pill-amber` / `pill-red` / `pill-strong` (+ `pill-lg`, `pill-wrap`); `Badge` | Bands, answered state, factor status |
| Progress bar | `bar` (+ `bar-md`, `bar-lg`, `bar-fixed`, `bar-fill`) with an inner `<span style={{ width }}>` | `ProgressBar`: a `progressbar` role with a label and value |
| Progress row | `progress-row` with `-name`, `-count`, `-bar`, `-pct` | Review: one row per pillar |
| Band scale | `band-scale`, `band-marker`, `band-labels` | Scorecard |
| Range bar | `range` | Impact estimate low–high with central marker |
| Data table | `DataTable`, or `components/TableScroll.tsx` (`table-box`, a focusable region) > `table.data` (+ `data-compact`, `data-flush`, `data-sm`/`md`/`lg` minimum widths) | Scrolls inside its box on small screens. `.num` right-aligns numbers. |
| Facts list | `dl.facts` | Label/value pairs |
| Item list | `list-plain item-list` > `li` with `item-head`, `item-title`, `item-meta` | A table's rows as cards on phones |
| Link list | `link-list` on a `ul` | One link per line, each 44px tall (form error summary) |
| Form field | `form-grid` > `field` (`full` for whole row) > `label` + `input`/`select`; `FormField` | 46px tall inputs. `form-card` for the form container, `form-actions` for its buttons. |
| Answer option | `option` with `aria-pressed` | Pillar criteria |
| Filter chip | `chip` with `aria-pressed` | Pipeline agency filter |
| Segmented control | `segmented` > `button[aria-pressed]` | Per household / whole project |
| Criterion card | `card` > `criterion-header`, `criterion-text`, `criterion-id`, `criterion-source` | Pillar screens |
| Info callout | `tint` (+ `tint-row` for icon and text side by side); `Callout` | Green; reassurance and tips |
| Warning notice | `notice` | Amber banner, e.g. "Sample figures", "Mock data" |
| Warning callout | `callout-warning` (+ `list-plain list-rows`); `Callout tone="warning"` | Amber box, e.g. unanswered criteria |
| Status notice | `components/Notice.tsx`: `notice` + `notice-error` / `notice-success` / `notice-info`, with `notice-body`, `notice-title`, `notice-actions` | Errors, warnings and confirmations. Title says what happened, text and buttons say what to do. Errors use `role="alert"`. See [states.md](./states.md). |
| Autosave indicator | `components/SaveStatus.tsx`, `save-status` + `-saved` / `-saving` / `-failed` | Next to the page title on Project details and Pillar screens |
| Field error | `field-error` under the input; input gets `aria-invalid="true"` and `aria-describedby` | 2px red border |
| Empty state | `empty-state` | Icon, title, one sentence, next action |
| Disabled action | `btn` with `aria-disabled="true"` | Always show the reason next to it |
| Confirm dialog | `components/ConfirmDialog.tsx`: `dialog`, `dialog-title`, `dialog-actions` | Modal `<dialog>` before an action that loses work. Safe choice first and focused, destructive last in `btn-danger`. On phones the actions stack full width in the same order, safe choice on top. See [states.md](./states.md) rule 7. |
| File picker | `dropzone` (+ `dropzone-error`) | Import step 1. Dashed box with a real `<input type="file">` and its label |
| Mockup state switcher | `statebar` (`components/StateBar.tsx`) | Design review only; removed when screens use real data |
| Formula | `pre.formula` | Methodology |
| Page actions | `page-actions` | Back / Next row at the end of a step |

## Responsive layouts

Designed for three widths (issue #4). Check every change at 375px and 768px.

| Range | Name | What changes |
|---|---|---|
| up to 640px | Phone | 16px page padding, smaller titles, Menu button, numbered step bar, wide tables become card lists, one column |
| 641–900px | Tablet | Desktop layout, but side panels sit below the main content and wide tables drop their minimum width so they fit |
| 901px and up | Desktop | As designed in the mockup |

**Rules**

- **No sideways page scroll.** Only a table may scroll sideways, inside its own `TableScroll` box, which takes keyboard focus so arrow keys scroll it.
- **Touch targets at least 44 × 44px** (`--tap`) for every button, link, input and select. The only exceptions are links inside a sentence (WCAG 2.5.8 inline exception) and the mockup's design-review bars (`mockbar`, `statebar`).
- **Show one view, not two half-views.** Where a table becomes cards, render both and hide one with `only-wide` / `only-narrow` (`display: none`, so screen readers get only the visible one).
- **Side panels drop below.** `.split-side` wraps under `.split-main` when there's no room for both (phones and tablets).
- **Options wrap.** Answer options, filter chips and actions sit in wrapping rows; never shrink their text to make them fit.

**Shared parts**

| Part | Phone (≤640px) | Tablet (768px) |
|---|---|---|
| Header and main nav | Brand and a **Menu** button (`aria-expanded`). The menu opens as a full-width list under the header and closes on Escape, on choosing a link, or on page change. | Brand left, three nav links right, as on desktop |
| Six-step bar | One row of numbered steps (1–6), current step filled. Labels stay for screen readers; the eyebrow ("Step 2 of 6 · Pillar 1 of 4") and page title name the step. | All six steps with labels in one row |
| Mockup banner and state bar | Wrap onto several lines (design review only) | One or two lines |

**Screens**

| Screen | Phone (≤640px) | Tablet (768px) |
|---|---|---|
| Home | Hero buttons stack. **Drafts list becomes cards**: name and action on the first line, problem badge, agency · units · last edited, progress bar. Pillar cards in one column. | Drafts table fits the card; pillar cards in two columns |
| Project details | Form fields in one column; "Why we ask" panel below the form; error summary links each 44px tall | Fields in two columns; panel below the form |
| Pillar screens (4) | Criterion cards full width; answer options wrap onto several lines; score summary and "All pillars" below the criteria | Same, with options on one or two lines |
| Review | Each pillar row wraps onto three lines; completeness panel below | Each pillar row on one line; completeness panel below |
| Scorecard | Overall score card, then pillar bars. **Where to gain points becomes cards**: criterion and gain on the first line, pillar and current score below. | Overall score card above the pillar bars; gains table fits |
| Impact estimate | Figure cards in one column; assumptions table scrolls inside its box; "What drives these savings" below | Figure cards in three columns; assumptions table fits; "What drives these savings" below |
| Methodology | "On this page" menu above the content; weights and bands tables stack; factor register scrolls inside its box | Menu above the content; factor register fits |
| Agency pipeline | KPI cards in one column; agency chips wrap. **Projects become cards**: name and score with band on the first line, agency · state · units · stage below. "Projects by stage" below. | KPI cards in three columns; projects table fits; "Projects by stage" below |

`tests/e2e/responsive.spec.ts` opens every screen state at 375px and 768px and fails on sideways page scroll or a touch target under 44px.

## Icons

`components/Icons.tsx`: 24×24 grid, 2px round stroke, drawn with `currentColor`, always `aria-hidden` (the text next to them carries the meaning).

| Icon | Use | Default tone |
|---|---|---|
| `SunIcon` | Passive architecture | brand |
| `BoltIcon` | Energy efficiency | brand |
| `DropIcon` | Water efficiency | brand |
| `LayersIcon` | Sustainable materials | brand |
| `CheckIcon` | Saved / done | brand |
| `LockIcon` | Data stays in this browser | brand |
| `WarnIcon` | Warnings, unanswered criteria | warning |
| `InfoIcon` | Mock-data notices | warning |
| `ErrorIcon` | Error notices, failed save | danger |
| `ClockIcon` | Saving… | inherit |
| `FileIcon` | Empty drafts list | brand |

`tone` is `brand` (`--green`), `warning` (`--amber-ink`), `danger` (`--red-ink`) or `inherit` (the surrounding text colour). `size` defaults to 18–28px depending on the icon. The GreenAfford leaf logo is inline in `SiteHeader.tsx` and uses `.brand-logo`.
