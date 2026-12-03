# Export file format

GACC exports a draft assessment as one JSON file (issue #14), so a draft can be kept or shared without a backend (ARCHITECTURE.md §5.5). The file is made and read in the browser; nothing is uploaded.

- Machine-readable schema: [`export-format.schema.json`](./export-format.schema.json) (JSON Schema, draft 2020-12). It is generated from the Zod schema `exportFileSchema` in [`lib/schema/exportFile.ts`](../lib/schema/exportFile.ts), and a unit test fails if the two differ. After changing the Zod schema, regenerate it with `npx vitest run lib/transfer -u`.
- Code: [`lib/transfer/`](../lib/transfer/) (`exportText`, `exportFileName`, `checkImport`, `saveImport`); the browser download is `downloadExport` in `lib/transfer/download.ts`.

## Example

```json
{
  "format": "gacc-assessment",
  "formatVersion": 1,
  "exportedAt": "2026-12-02T10:00:00.000Z",
  "assessment": {
    "id": "a1b2c3",
    "project": {
      "name": "Residensi Block A",
      "agency": "PR1MA",
      "state": "Selangor",
      "units": 480,
      "unitType": "apartment",
      "householdSize": 4
    },
    "answers": { "PA-01": "fully", "PA-04": true, "EE-02": "3-star" },
    "criteriaSetVersion": "2026.1",
    "createdAt": "2026-11-28T09:00:00.000Z",
    "updatedAt": "2026-12-01T14:30:00.000Z"
  }
}
```

## Fields

| Field | Meaning |
|---|---|
| `format` | Always `"gacc-assessment"`. A file without it is "not a GACC assessment file". |
| `formatVersion` | Version of this file format, now `1`. A file from a newer format is refused. |
| `exportedAt` | When the file was exported (ISO date-time, UTC). Shown in the import preview. |
| `factorSetVersion` | Optional. The factor set the results were worked out with, e.g. `"2026.1"`, when the file was exported from Results (#22). Exports from other screens leave it out. It records what the results used; importing ignores it. |
| `assessment.id` | The draft's ID. Importing a file whose ID is already in the browser asks: replace that copy, or import as a copy with a new ID. |
| `assessment.project` | Project details as typed so far. Every field is optional, as in a draft. See `ProjectDetailsDraft` in [data-model.md](./data-model.md). |
| `assessment.answers` | Answers by criterion ID (`"PA-01"`): `true`/`false` for yes/no, the option value for a choice, or a number. Unanswered criteria are left out. |
| `assessment.criteriaSetVersion` | The criteria set the answers were given against, e.g. `"2026.1"`. |
| `assessment.createdAt`, `.updatedAt` | When the draft was started and last edited (ISO date-time). |

No result is stored in the file: scores and impact are worked out again from the answers when it's opened (#13). An export from Results records the criteria set (`assessment.criteriaSetVersion`) and the factor set (`factorSetVersion`) its numbers came from. Nothing in the file identifies a household.

## Importing

1. **Check.** Only `.json` files up to 1 MB are read. The file is validated with Zod; each problem is listed in words the import screen shows (field or criterion, and what's wrong). Nothing is saved yet.
2. **Older criteria set.** A file from an older set is updated to the current one on import: an answer is kept only if its criterion is unchanged and the answer still fits; changed, removed and new criteria become not answered, so the score may change. The file itself isn't changed. A file from a newer set than the app has is refused.
3. **Save.** The draft is saved through the `StorageAdapter`. Imported as it is, it is identical to the draft that was exported (same ID and dates). A copy gets a new ID and today's date, and an updated older file gets today's "Last edited".
