# Tally Sticks

A budget variance post-mortem where each cost centre’s difference from plan is decomposed exactly into price, pure volume, and mix; material variances must be explained; timing is separated from permanent; and forecast accuracy and bias are measured.

![Screenshot](apps/tally-sticks/docs/screenshot.png)


## This repository

```text
apps/tally-sticks/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

Most budget post-mortems are a spreadsheet with a total variance and a paragraph of excuses. They cannot say how much overspend came from price versus volume versus a shift in mix, which variances reverse on their own, or whether forecasts were systematically padded. Tally Sticks supports management accounting and FP&A variance analysis; it supports the process and is not audited financial reporting advice.

## What it looks like

An Exchequer wooden rack of notched hazelwood tally sticks in raking winter light: each cost centre is a stick split lengthwise into its budget half (stock) and actual half (foil). Overspend or underspend slides the foil past the stock, opening a stepped variance gap segmented by price, pure volume, and mix. Lenses (`Total variance`, `Price vs volume`, `Controllable`, `Materiality`, `Cost centre`), View-as (`Finance lead` / `Cost-centre owner`), Today panel, month selector, and an accessible List view share the exact same numbers. Tools: **Survey**, **Cargo manifest**, **Harbour master**, **Reforecast**, and **Post-voyage report**. Pure SVG renderer with reduced-motion support.

## Prerequisites

- Microsoft Fabric Apps workload enabled on a Fabric capacity workspace
- Workspace Edit permission
- Node.js 20+

## Run locally

```bash
npm install
npm run dev -w @x10/tally-sticks
```

`npm run dev` runs in demo mode with deterministic seed data and a persona switcher. Use `npm run dev:fabric -w @x10/tally-sticks` to run against a local Rayfin Fabric backend.

## Deploy

```bash
cd apps/tally-sticks
npx rayfin up --workspace-id <workspace-id>
```

## Seed

```bash
npm run seed:fabric -w @x10/tally-sticks -- --admin-email you@org.com
```

The first persona (`Finance partner`) is the admin role; in Fabric mode, assign admin in the `Person` table.

## How it works

| Entity | Purpose | Row security |
| --- | --- | --- |
| `CostCentre` | Cost centre master (code, category, owner) | Read: authenticated; Rename: `claims.sub.eq(item.ownerSub)` (`include: ['name']`) |
| `BudgetLine` | Monthly planned qty & price per line | Read & create: authenticated; update/delete admin in domain |
| `ActualLine` | Monthly actual qty & price per line | Read & create: authenticated; update/delete admin in domain |
| `VarianceNote` | Written explanation for a material month | Read: authenticated; Write: `claims.sub.eq(item.authorSub)` |
| `Reforecast` | Point-in-time monthly forecast amount | Read: authenticated; Write: `claims.sub.eq(item.ownerSub)` |

Domain rules (`src/domain/rules.ts` & `src/domain/config.ts`):
- **Price & volume**: `price = (Pa - Pp) × Qa`, `volume = (Qa - Qp) × Pp`; exact identity.
- **Mix**: `pureVolume = (ΣQa - ΣQp) × plannedAvgPrice`, `mix = Σ(Qa_i - ΣQa × share_i) × Pp_i`; exact identity.
- **Materiality**: `|variance| ≥ 5% × budget` or `|variance| ≥ $2,000`.
- **Forecast bias**: 4+ consecutive months of positive bias = `padding`; negative = `optimism`.
- **Timing & exit gap**: cumulative variance returning within ±2% of cumulative budget within 3 months = `timing`; `exitGap = (Q4 mean × 12) − nextYearBudget`.

## Known limits

- Admin-only CSV import and budget/actual update/delete restrictions are enforced in `src/domain/tally.ts`.

## Later

- Multi-currency FX variance isolation.
- Automated ERP actuals sync via Fabric Dataflows.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 12.6 – Tally Sticks

**Blurb:** Built by Datachain Consulting for AI at Work, Tally Sticks turns annual budget variance post-mortems into an Exchequer rack of split hazelwood tally sticks. Each stick splits lengthwise into budget stock and actual foil, opening a stepped variance gap segmented into exact price, pure volume, and mix drivers. Finance teams flag unexplained material variances, separate timing reversals from permanent shifts, and catch recurring forecast padding before next year’s budget locks.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
