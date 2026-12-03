# Data model

The shared types live in [`lib/schema/`](../lib/schema/) (issue #6). There is no database in the MVP (ADR-01), so these types are the data model. Import them from `@/lib/schema`.

| File | What it defines | Runtime validation |
|---|---|---|
| [`project.ts`](../lib/schema/project.ts) | `ProjectDetails`, its draft form, agencies, states, unit types, stages, limits and messages | Zod: `projectDetailsSchema` (form), `projectDetailsDraftSchema` (drafts) |
| [`criteria.ts`](../lib/schema/criteria.ts) | `PillarId`, `Pillar`, `Criterion` (boolean / select / number input), `CriteriaSet`, score bands | Types only; the config is type-checked and unit-tested (#7) |
| [`factors.ts`](../lib/schema/factors.ts) | `Factor<T>` (value, unit, source, effective date, status), `FactorSet`, block tariffs, ranges, savings per measure | Types only; config (#8) |
| [`assessment.ts`](../lib/schema/assessment.ts) | `Assessment` (id, project details, answers, criteria set version, timestamps) | Zod: `assessmentSchema` |
| [`results.ts`](../lib/schema/results.ts) | `ScoreResult`, `ImpactResult` (low / central / high), `AssessmentResult` with both versions | Types only; computed, never imported |
| [`pipeline.ts`](../lib/schema/pipeline.ts) | `PipelineProject`, `pipelineAgencies` | Zod: `pipelineProjectSchema`. `data/mock/pipeline.json` is validated when `MockPipelineRepository` (#16) loads it |
| [`exportFile.ts`](../lib/schema/exportFile.ts) | `ExportFile`, `parseExportText`, `parseExportFile`, `toExportFile` | Zod: `exportFileSchema`, with readable problems for the import error. Published as [export-format.md](./export-format.md) and its JSON Schema |

## Rules

- **User data is validated, config is typed.** Anything typed by a user or read from a file or browser storage goes through a Zod schema. Criteria and factor config is checked by the compiler and its own tests.
- **Drafts are loose, forms are strict.** A saved draft (`projectDetailsDraftSchema`) accepts half-filled details, so autosave never loses typing. Moving on from Project details uses `projectDetailsSchema`, whose messages match [states.md](./states.md).
- **Check before estimating impact.** Drafts and imported files can hold half-typed values, such as 0 units. Run `impactInputsSchema` on `Assessment.project` before #11 uses it; if it fails, show the "project details missing" state.
- **Unanswered criteria are absent** from `Assessment.answers`. They are not stored as `null`.
- **Answers are checked against the criteria set separately** (#9). The schema only checks that an answer is a boolean, an option value or a number.
- **Every result records its versions** (`criteriaSetVersion`, `factorSetVersion`) and carries the `indicative-pre-screening` label. `buildResult` (#13, `lib/results/`) scores against the draft's own criteria set and the current factor set; pass a result's `factorSetVersion` to re-run it with the factors it was made with. A version the app no longer has is refused, never swapped for another set.
- **Factor values are assumptions.** Each has a status. While any factor used is not "Confirmed" (To source, To confirm or Draft), `ImpactResult.hasUnconfirmedFactors` is true and the Impact screen shows its warning.

## Where each screen field lives

### Home

| Field | Type |
|---|---|
| Draft project name, agency, units | `Assessment.project.name`, `.agency`, `.units` |
| Progress ("2 of 4 pillars") | Worked out from `Assessment.answers` and `CriteriaSet.criteria` (#9) |
| Last edited | `Assessment.updatedAt` |
| "Older criteria set (2025.2)" | `Assessment.criteriaSetVersion` compared with the current `CriteriaSet.version` |
| "Can't be read" | A stored draft that fails `assessmentSchema` (#9) |
| Import errors | `parseExportText` / `parseExportFile` problems |
| Pillar cards: name, criteria count | `Pillar.name`; count of `Criterion` per `pillar` |

### Project details

| Field | Type |
|---|---|
| Project name, agency, state, units, unit type, floor area, household size, stage | `ProjectDetails.name`, `.agency`, `.state`, `.units`, `.unitType`, `.floorAreaM2`, `.householdSize`, `.stage` |
| Field errors | `projectMessages`, raised by `projectDetailsSchema` |
| Save status | UI state from the storage adapter (#9), not stored |

### Pillar screens

| Field | Type |
|---|---|
| Pillar name, intro, "Passive score" | `Pillar.name`, `.intro`, `.shortName` |
| Criterion ID, title, description | `Criterion.id`, `.title`, `.description` |
| Answer options and their points | `Criterion.input` (`SelectOption.label`, `.points`; boolean = `maxPoints`; number `bands`) |
| "Source: GBI EQ4 Daylighting · GreenRE RES 1-3 Daylighting" | `Criterion.sources` (`ref: null` shows "(no equivalent clause)") |
| "1 of 2 pts" / "Not answered" | `CriterionScore.points`, `.maxPoints`, `.answered` |
| Pillar score, points, answered count | `PillarScore.pct`, `.earned`, `.available`, `.answeredCount`, `.criteriaCount` |

### Review

| Field | Type |
|---|---|
| Unanswered criteria list | `ScoreResult.unanswered` with each `Criterion.title` and `Pillar.name` |
| Per-pillar answered and % | `PillarScore` |
| Project details | `ProjectDetails` (labels from `unitTypeLabels`, `developmentStageLabels`) |
| "Missing" project details | `impactRequiredFields` that fail `impactInputsSchema` |
| Completeness "15 of 19" | Count of `Assessment.answers` / `CriteriaSet.criteria` |
| "Criteria set 2026.1 (draft)" | `CriteriaSet.version`, `.status` |

### Scorecard

| Field | Type |
|---|---|
| Header: project, agency, units, state | `ProjectDetails` |
| Overall score and band | `ScoreResult.overallPct`, `.band` |
| Band scale labels | `CriteriaSet.bands` (`BandThreshold.label`, `.minPct`) |
| "Draft weights, 25% each" | `Pillar.weight` |
| Score by pillar | `PillarScore` |
| Where to gain points: criterion, pillar, now, gain | `PointsGain.criterionId`, `.overallGain`; "Now" from `CriterionScore` |
| "Indicative pre-screening" | `ScoreResult.label` |

### Impact estimate

| Field | Type |
|---|---|
| Electricity saved, bill savings, utility cost reduction, carbon avoided, water saved | `ImpactFigures.electricityKwh`, `.electricityBillRm`, `.utilityCostReductionPct`, `.carbonT`, `.waterM3` (also `.waterBillRm`), each a `Range` |
| Per household / Whole project | `ImpactResult.perHousehold`, `.wholeProject`, `.units` |
| Assumptions table: factor, value used, source | `ImpactResult.factorsUsed` (`FactorUsed.name`, `.valueText`, `.source`, `.effectiveDate`, `.status`) |
| "Factors not sourced yet" warning | `ImpactResult.hasUnconfirmedFactors` |
| "Project details missing" | `AssessmentResult.impact` is `null`; the fields are in `AssessmentResult.impactMissing` |

### Methodology

| Field | Type |
|---|---|
| Pillar weights | `pillarWeights` (`lib/results/`): `Pillar.weight` as a whole percentage |
| Bands | `bandRanges`: each band from its `BandThreshold.minPct` to one below the next band's, the top band to 100 |
| Pillars that save energy or water | `savingPillars`: pillars with a criterion in `FactorSet.measureSavings` |
| Factor register: factor, value, source, effective date, status | `factorRegister`: every factor in `allFactors(set)`, with `Factor.name`, `.value` with `.unit` (none while "To source"), `.source`, `.effectiveDate`, `.status` |
| Versions | `CriteriaSet.version` (draft while `.status` is `draft`), `FactorSet.version` (draft while any factor is not "Confirmed", `isDraftFactorSet`) |

### Agency pipeline

| Field | Type |
|---|---|
| Project, agency, state, units, score, stage | `PipelineProject.name`, `.agency`, `.state`, `.units`, `.overallPct`, `.stage` |
| Band pill | `bandOf` (`lib/pipeline/`): `overallPct` against `CriteriaSet.bands`, rounded as the Scorecard does |
| Agency filter | `filterByAgency`, with `agencyFilters` ("All" first) |
| KPIs | `summarize`: `.projects`, `.totalUnits`, `.averagePct`, `.goodOrBetter`, `.goodMinPct` |
| Projects by stage | `countByStage` |
