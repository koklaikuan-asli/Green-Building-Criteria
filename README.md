# GreenAfford Criteria Checker (GACC)

A green-building pre-screening scorecard for Malaysian affordable-housing agencies (**KPKT GLCs, PR1MA, SPNB**). It scores a housing project on four pillars and estimates household bill savings and carbon avoided. Results are an **indicative pre-screen**, not a GBI Malaysia or GreenRE rating.

- **Live site:** [green-building-criteria.vercel.app](https://green-building-criteria.vercel.app)
- **Repository:** [github.com/koklaikuan-asli/Green-Building-Criteria](https://github.com/koklaikuan-asli/Green-Building-Criteria)
- **Architecture:** [ARCHITECTURE.md](./ARCHITECTURE.md) · **Design system:** [docs/design-system.md](./docs/design-system.md) · **Original brief:** [greenafford_criteria_checker_mvp_readme.md](./greenafford_criteria_checker_mvp_readme.md)

## Quick start

Needs Node.js 22 or later.

```bash
git clone https://github.com/koklaikuan-asli/Green-Building-Criteria.git && cd Green-Building-Criteria
cp .env.example .env.local
npm install && npm run dev
```

Then open http://localhost:3000.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the dev server on port 3000 |
| `npm run build` | Builds the production app |
| `npm run start` | Serves the production build |
| `npm run typecheck` | Generates Next.js route types, then runs `tsc --noEmit` (strict mode) |
| `npm run lint` | Runs ESLint with the Next.js and TypeScript rules |
| `npm run test` | Runs the Vitest unit tests once (`npm run test:watch` to keep watching) |
| `npm run test:e2e` | Builds the app and runs the Playwright suite: the full-flow smoke test (home → every pillar → review → every results screen), every screen's states, phone and tablet layouts, the keyboard-only assessment and the axe accessibility scan. Run `npx playwright install chromium` once first. Uses port 3210; set `E2E_PORT` to change it |
| `npm run check:contrast` | Checks the design tokens' text contrast against WCAG AA |

## Checks on pull requests

The GitHub Action in [.github/workflows/ci.yml](./.github/workflows/ci.yml) runs typecheck, lint, unit tests and the smoke test on every pull request. A failing check blocks the merge once it is marked as required in the branch protection for `main`.

Before opening a pull request, follow the steps in [CLAUDE.md](./CLAUDE.md) and [.github/REVIEW_GUIDE.md](./.github/REVIEW_GUIDE.md).

## Deployment

Vercel deploys `main` to production automatically and builds a preview for every pull request. Security headers, including the Content Security Policy, are set in [next.config.ts](./next.config.ts). The MVP needs no environment variables; future keys go in `.env.example` and in Vercel's Environment Variables.
