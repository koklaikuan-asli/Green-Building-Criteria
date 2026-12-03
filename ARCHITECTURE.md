# GreenAfford Criteria Checker (GACC): Architecture

> Status: MVP · Last updated: 2026-12-02
> Source brief: [`greenafford_criteria_checker_mvp_readme.md`](./greenafford_criteria_checker_mvp_readme.md)

## 1. Context and goals

GACC is a web tool that pre-screens green-building performance. Affordable-housing agencies (**KPKT GLCs, PR1MA, SPNB**) use it to check a proposed project against criteria from **GBI Malaysia** and **GreenRE** before formal certification. It also estimates the benefit to households and the climate.

The problem it targets: B40/M40 households, about 6.57M of them, carry an annual energy burden of about RM 4.04B. The goal is to build sustainability into the **RMK-13 1M affordable-housing pipeline** (SDGs 7, 11 and 13).

### MVP goals

| # | Goal | Status |
|---|------|--------|
| G1 | Score a project on the 4 pillars: Passive Architecture, Energy Efficiency (EE), Water Efficiency (WE), Sustainable Materials | ✅ In scope |
| G2 | Estimate household utility cost reduction (%, kWh, RM) | ✅ In scope |
| G3 | Estimate carbon avoidance (tCO₂e) | ✅ In scope |
| G4 | Agency pipeline view (KPKT GLCs / PR1MA / SPNB) | 🚧 Mocked data only |

### Non-goals (MVP)

- Government SSO or any other login
- Multi-tier review and approval workflows
- Official PDF certification. GACC is a **pre-screening** tool, not a certifying body.
- Live integration with GBI or GreenRE systems

### Quality goals

1. **Transparency.** Every score and estimate must trace back to a named criterion, weight and assumption.
2. **Ease of change.** Criteria, weights and emission or tariff factors live in config, not code.
3. **Low cost and simple operation.** Static or edge hosting on Vercel, with no database in the MVP.
4. **Credibility.** The calculation code is pure, covered by unit tests, and gives the same result every time.

---

## 2. System overview

```mermaid
flowchart LR
    U[Agency user<br/>KPKT GLC / PR1MA / SPNB] -->|browser| APP

    subgraph Vercel
      APP[Next.js app<br/>React UI]
    end

    subgraph "Bundled with app (build time)"
      CFG[(Criteria config<br/>pillars, criteria, weights)]
      FAC[(Factor config<br/>tariffs, grid EF, baselines)]
      MOCK[(Mock pipeline data)]
    end

    APP --> ENG[Scoring engine]
    APP --> CALC[Impact calculators]
    ENG --> CFG
    CALC --> FAC
    APP --> MOCK
    APP -->|draft assessments| LS[(Browser localStorage)]
```

The MVP is a **single Next.js application** with **no backend database**. All domain logic runs as pure TypeScript functions. The same functions work in the browser and, later, in server routes. Reference data (criteria, factors and mock pipeline) is typed configuration bundled at build time.

---

## 3. Tech stack

| Layer | Choice | Why |
|-------|--------|-----|
| Language | TypeScript (strict) | Typed domain model for criteria and calculations |
| Framework | Next.js (App Router) + React | Mixes server and client rendering; deploys to Vercel with no setup |
| Styling | Plain CSS with design tokens (CSS custom properties) in `app/globals.css` | Already used by all 11 screens; no extra dependency. See [docs/design-system.md](./docs/design-system.md) and ADR-06 |
| Forms and validation | Zod (schemas in `lib/schema/`); React Hook Form with `@hookform/resolvers` (#19) | One schema handles both form validation and engine input types |
| Charts | Recharts *(proposed)* | Pillar radar or bar charts and savings visuals |
| Testing | Vitest (unit), Playwright (e2e smoke) | The scoring and calculator code must be tested |
| Source control | GitHub | Pull-request workflow |
| Hosting / CI | Vercel | Deploys `main` automatically and builds a preview for each PR |

---

## 4. Logical architecture

The app has four layers. Dependencies only point downward.

```mermaid
flowchart TB
    UI["Presentation<br/>app/ routes, components/"]
    APPL["Application<br/>hooks, assessment state, persistence adapter"]
    DOM["Domain (pure TS)<br/>scoring engine · impact calculators · types"]
    DATA["Reference data<br/>config/criteria · config/factors · data/mock"]

    UI --> APPL --> DOM --> DATA
```

- **Domain** has no React and no I/O. It takes plain inputs and returns results along with the reasoning behind them, so it can be fully unit-tested.
- **Application** keeps the assessment being edited and saves drafts through a `StorageAdapter` interface. The MVP uses localStorage, and a database can replace it later.
- **Presentation** contains the forms, the results dashboard and the pipeline view.

---

## 5. Key components

### 5.1 Criteria configuration (`config/criteria/`)

This config is a typed, versioned definition of the scorecard. Each criterion has a `source` field that links it to a GBI or GreenRE reference, which keeps scores traceable (quality goal 1).

```ts
type PillarId = 'passive' | 'energy' | 'water' | 'materials';

interface Criterion {
  id: string;                 // e.g. "EE-03"
  pillar: PillarId;
  title: string;
  description: string;
  sources: { scheme: 'GBI' | 'GreenRE'; ref: string | null }[];  // item code and title, e.g. "EQ4 Daylighting"; null = no equivalent clause (ADR-07)
  input:
    | { kind: 'boolean' }
    | { kind: 'select'; options: { value: string; label: string; points: number }[] }
    | { kind: 'number'; unit: string; bands: { min?: number; max?: number; points: number }[] };
  maxPoints: number;
}

interface CriteriaSet {
  version: string;            // e.g. "2026.1"
  pillars: { id: PillarId; name: string; weight: number }[]; // weights sum to 1
  criteria: Criterion[];
  bands: { id: BandId; label: string; minPct: number }[];    // score band thresholds
}
```

The full types, including factors, assessments and results, are in `lib/schema/`. [docs/data-model.md](./docs/data-model.md) maps every field on the screens to its type.

### 5.2 Scoring engine (`lib/scoring/`)

```ts
scoreAssessment(input: AssessmentInput, set: CriteriaSet): ScoreResult
```

1. Score each answered criterion against its input rule, from 0 up to `maxPoints`.
2. Pillar score = points earned ÷ points available in that pillar, shown as 0–100%.
3. Overall score = weighted sum of the pillar scores.
4. Assign an indicative band, for example *Not ready / Emerging / Good / Strong*. Band thresholds live in config.
5. Return a breakdown for every criterion, plus a list of **unanswered** criteria, so partial assessments still make sense.

The result is labelled **"indicative pre-screening"**. It is not a GBI or GreenRE rating.

### 5.3 Impact calculators (`lib/impact/`)

These are pure functions driven by `config/factors/`:

```
baseline_kWh/yr   = household baseline consumption (by unit type)
saving_%          = f(EE + Passive scores, specific measures)  // from factor table
saved_kWh/yr      = baseline_kWh × saving_%
saved_RM/yr       = tariff(baseline_kWh) − tariff(baseline_kWh − saved_kWh)   // block tariff
CO2_avoided_t/yr  = saved_kWh × grid_emission_factor / 1000
Project totals    = per-household values × number of units
```

The water-savings calculation works the same way, using water efficiency (WE) measures and the water tariff.

- **Tariffs** are modelled as block tariffs, not a flat rate, because the savings are worth different amounts in different blocks.
- **Factors** (baseline kWh, tariff blocks, grid emission factor and saving percentage per measure) are **assumptions with a cited source and an effective date**. The UI shows them so users can see what the estimate rests on.
- Outputs are shown as **ranges** (low / central / high) rather than single exact figures.

> ⚠️ Factor values such as the TNB tariff blocks and the Peninsular, Sabah and Sarawak grid emission factors must be sourced and checked before launch. They are deliberately left out of this document.

### 5.4 Agency pipeline view (`app/pipeline/`) 🚧

This is a read-only dashboard over `data/mock/pipeline.json`. It shows projects by agency, their pre-screen band and how far adoption has progressed. For now it shows a **"Mock data"** banner. A `PipelineRepository` interface (`lib/pipeline/`) wraps the data source, so a real data source can replace the mock without UI changes. Bands use the same thresholds and rounding as the scoring engine.

### 5.5 Persistence

| Data | MVP storage | Later |
|------|-------------|-------|
| Criteria and factors | Bundled TS/JSON config, versioned in Git | Admin-editable store |
| Draft assessments | Browser `localStorage` | Database (e.g. Vercel Postgres or Supabase) |
| Pipeline | Mock JSON | Agency data feed / DB |

Assessments can be exported and imported as **JSON** so they can be shared without a backend. The format is published in [docs/export-format.md](./docs/export-format.md), with a JSON Schema.

---

## 6. Repository structure

Entries marked *(planned)* don't exist yet. Later tickets add them.

```
Green-Building-Criteria/
├─ app/
│  ├─ page.tsx                  # Home: start or resume an assessment
│  ├─ layout.tsx
│  ├─ globals.css               # Design tokens and component classes
│  ├─ assess/
│  │  ├─ project/page.tsx       # Step 1: project details
│  │  ├─ [pillar]/page.tsx      # Steps 2–5: passive, energy, water, materials
│  │  └─ review/page.tsx        # Step 6: review answers and gaps
│  ├─ results/
│  │  ├─ page.tsx               # Scorecard
│  │  └─ impact/page.tsx        # Household and carbon impact estimates
│  ├─ pipeline/page.tsx         # Agency pipeline (mock)
│  ├─ methodology/page.tsx      # How scores and estimates are worked out
│  └─ states/page.tsx           # Mockup only: every screen state, for design review
├─ components/                  # SiteHeader, Stepper, HomeView, ImportView, DraftScreen, ProjectForm, PillarForm,
│  │                            # ReviewView, ScorecardView, AllCriteriaView, ResultsHeader, Icons, Notice, SaveStatus, ImpactView, PipelineView, StateBar, ...
│  └─ ui/                       # Shared UI: Button, Card, Badge, ProgressBar, FormField, Callout, DataTable
├─ lib/
│  ├─ mockData.ts               # Sample data for the mockup screens
│  ├─ mockStates.ts             # Mockup only: which states each screen not yet on real data can show
│  ├─ routes.ts                 # Links to a draft's screens (?draft=<id>) + tests
│  ├─ scoring/                  # scoreAssessment (pure) + tests
│  ├─ impact/                   # energy, water, carbon calculators + tests
│  ├─ persistence/              # StorageAdapter, localStorage + in-memory adapters, StorageProvider + tests
│  ├─ assessment/               # Answer checks, progress, step status, Home draft rows, autosave DraftSession, useAssessment hook + tests
│  ├─ results/                  # buildResult (pure, version-stamped), useResult hook + tests
│  ├─ transfer/                 # Export and import drafts as JSON, browser download + tests
│  ├─ i18n/                     # UI message catalog (English) and format() + tests
│  ├─ pipeline/                 # PipelineRepository (mock), filter and summary figures, usePipeline hook, mockup-state repositories (mockStates.ts) + tests
│  └─ schema/                   # Shared types and Zod schemas (data model)
├─ config/
│  ├─ criteria/                 # CriteriaSet per version (2026.1 draft) + tests
│  └─ factors/                  # FactorSet per version (2026.1, all "To source") + lookups + tests
├─ data/mock/pipeline.json      # Agency pipeline sample projects, read only through PipelineRepository
├─ tests/e2e/                   # Playwright smoke test
├─ scripts/check-contrast.mjs   # Design-token contrast check
├─ docs/                       # design-system.md, states.md, data-model.md, export-format.md (+ JSON Schema)
├─ .github/                     # CI workflow, PR template, review guide
├─ next.config.ts               # Security headers, including the CSP
├─ eslint.config.mjs · vitest.config.mts · playwright.config.ts
├─ .env.example
├─ ARCHITECTURE.md
└─ README.md
```

Unit tests sit next to the code they test, as `*.test.ts`.

---

## 7. Main user flow

```mermaid
sequenceDiagram
    actor User as Agency officer
    participant UI as Assessment form
    participant Store as localStorage
    participant Eng as Scoring engine
    participant Calc as Impact calculators

    User->>UI: Enter project basics (units, unit type, region)
    loop For each pillar
        User->>UI: Answer criteria
        UI->>Store: Autosave draft
    end
    UI->>Eng: scoreAssessment(input, criteriaSet)
    Eng-->>UI: Pillar + overall scores, breakdown
    UI->>Calc: estimateImpact(input, scores, factors)
    Calc-->>UI: kWh, RM, tCO₂e (ranges) + assumptions
    UI-->>User: Results dashboard + JSON export
```

---

## 8. Cross-cutting concerns

- **Security and privacy.** There is no login and no server-side storage of user data in the MVP. Project data stays in the user's browser. Strict Next.js security headers (CSP) are set. Nothing that could identify a household is collected.
- **Configuration and secrets.** The MVP needs no secrets. `.env.example` is kept for future keys such as a database URL or analytics. Keys for each environment are set in Vercel's Environment Variables.
- **Versioning.** Every result records the `criteriaSet.version` and the factor-set version, so older results can be reproduced after the config changes.
- **Accessibility and language.** The target is WCAG 2.1 AA. UI text is structured for adding Bahasa Malaysia alongside English (i18n-ready). The Playwright suite checks it on every change (#26): an axe-core scan of every screen and its dialogs and error states at desktop and phone widths (`tests/e2e/a11y.spec.ts`; any WCAG 2.1 A/AA violation fails, as does a critical or serious best-practice one), the accessibility tree of forms, answer buttons, tables and charts, the full assessment by keyboard only (`tests/e2e/keyboard.spec.ts`), and no sideways page scroll at 375 px (`tests/e2e/responsive.spec.ts`). No screen reader (NVDA or VoiceOver) run is part of it.
- **Performance.** Content is mostly static and calculations run on the client, so pages should load fast on agency networks.
- **Observability.** Vercel Analytics, plus error reporting such as Sentry, is optional and can be added later.

---

## 9. Build, test and deployment

```mermaid
flowchart LR
    DEV[Feature branch] -->|PR| GH[GitHub]
    GH -->|CI: typecheck · lint · vitest| CHK{Pass?}
    CHK -->|yes| PREV[Vercel preview URL]
    PREV -->|review + merge| MAIN[main]
    MAIN -->|auto-deploy| PROD[Vercel production]
```

- `npm run dev` / `build` / `test` / `lint` / `typecheck` / `test:e2e`
- PRs must pass typecheck, lint, unit tests and the Playwright smoke test before merging. The GitHub Action in `.github/workflows/ci.yml` runs them on every PR.
- Changes to criteria or factors go through a PR like any code change, which gives them an audit trail.

---

## 10. Architecture decisions

| ID | Decision | Rationale |
|----|----------|-----------|
| ADR-01 | No backend DB in the MVP; drafts are kept in localStorage | Scope excludes auth and workflows, and this keeps hosting simple and free of data-residency concerns |
| ADR-02 | Criteria and factors are typed config, not hard-coded logic | They can be updated as GBI/GreenRE or tariffs change, and each score can be traced to its source |
| ADR-03 | Domain logic is pure TypeScript with no framework code | Testable, works in both browser and server code, and is ready for a future API |
| ADR-04 | Results are labelled "indicative pre-screening" and impacts shown as ranges | Avoids being mistaken for certification and is honest about uncertainty |
| ADR-05 | Repository and adapter interfaces for pipeline data and storage | Mock data and localStorage can be replaced without UI changes |
| ADR-06 | Plain CSS with design tokens, not Tailwind (decided 2026-12-02, issue #1) | The 11 screens were already built in plain CSS with custom properties, so moving to Tailwind meant rewriting every screen for no user-facing gain and adding a dependency. Tokens, component classes and a contrast check (`npm run check:contrast`) give the same consistency. Revisit if the component count grows a lot. |
| ADR-07 | GBI and GreenRE criteria are paraphrased with a reference, never quoted (decided 2026-12-04, issue #28) | Both schemes reserve their criteria: GBI's RNC tool (v3.0, July 2013) forbids using or reproducing any part without Greenbuildingindex Sdn Bhd's prior written permission, and GreenRE's RES v4.0 (Jan 2026) forbids reproducing, displaying or distributing its criteria without GreenRE Sdn Bhd's prior written consent. So GACC shows its own titles and descriptions and cites each scheme's item code and title as the source (`Criterion.sources`), quoting no criteria text or threshold tables. A scheme with no equivalent clause has `ref: null`, shown as "(no equivalent clause)". Public standards a criterion relies on (CIDB IBS score, MS 1525, Energy Commission star ratings) may be named directly. Quoting would need written consent from both bodies. |

---

## 11. Future evolution (post-MVP)

1. **Persistence and accounts.** Add a database and agency logins, with government SSO when it is in scope.
2. **Workflow.** Submit → review → approve, with roles for each agency.
3. **Reporting.** Exportable PDF pre-screen reports, clearly marked as non-certification.
4. **Live pipeline.** Integrate with agency project registries and roll up impact totals for RMK-13 reporting.
5. **Criteria admin.** A UI for updating criteria sets and factors, with version history.

---

## 12. Open questions and risks

| # | Item | Notes |
|---|------|-------|
| Q1 | ~~Licensing and permitted use of GBI and GreenRE criteria text~~ | Resolved in #28: paraphrase with a reference (ADR-07). Still to confirm with GBI that RNC v3.0/3.1 is its current residential tool |
| Q2 | Authoritative factor sources | TNB tariff, ST/SEDA grid emission factors, B40/M40 baseline consumption by unit type |
| Q3 | Pillar weights | Need agreement with stakeholders, since they directly affect the overall score |
| Q4 | Regional variation | Peninsular vs Sabah vs Sarawak tariffs and grid factors |
| R1 | Users may treat the score as certification | Mitigated by clear labelling and disclaimers (ADR-04) |
| R2 | ~~Brief has placeholder links~~ | Resolved in #2: the README and brief link to the real repository and deployment |
