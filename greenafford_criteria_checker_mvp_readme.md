# GreenAfford Criteria Checker (GACC) — MVP

A digital green-building pre-screening scorecard for Malaysian affordable housing agencies (**KPKT GLCs, PR1MA, SPNB**) to reduce B40/M40 household utility costs and carbon emissions under **RMK-13**.

🔗 **Live Preview:** [green-building-criteria.vercel.app](https://green-building-criteria.vercel.app)

## Purpose
Addresses the RM 4.04B annual energy burden on 6.57M B40/M40 households by embedding GBI Malaysia & GreenRE sustainability criteria into the RMK-13 1M affordable housing pipeline (SDGs 7, 11, 13).

## MVP Scope & Features
* ✅ **4-Pillar Scorecard:** Evaluates projects across *Passive Architecture*, *Energy Efficiency (EE)*, *Water Efficiency (WE)*, and *Sustainable Materials*.
* ✅ **Impact Calculators:** Estimates **Household Utility Cost Reduction (%)** (kWh/RM savings) and **Carbon Avoidance** (tonnes of $\text{CO}_2$ avoided).
* 🚧 **Agency Pipeline View:** Mocked adoption tracking for KPKT GLCs, PR1MA, and SPNB.
* ❌ **Out of Scope:** Government SSO auth, multi-tier approval workflows, and official PDF certification.

## Tech Stack
**TypeScript** • **React / Next.js** • **GitHub** • **Vercel**

## Quick Start
```bash
git clone https://github.com/koklaikuan-asli/Green-Building-Criteria.git && cd Green-Building-Criteria
cp .env.example .env.local
npm install && npm run dev
```

## Deployment
Auto-deploys to **Vercel** on every push to `main` (PRs generate preview URLs). Add any keys from `.env.example` to Vercel's Environment Variables.