# Database (`@scholarforge/database`)

Standalone MongoDB data layer built with **Mongoose 9**, imported directly by `backend/`.

## Contents

- `config/db.js` — Connection helper (`connectDatabase`, `disconnectDatabase`, `getConnectionState`, `isDatabaseConnected`).
- `models/Paper.js` — Research paper schema (authors, ordered sections with word-count pre-save hook, references, generation metadata, full-text and compound indexes).
- `models/Template.js` — Venue blueprint schema (`IEEE`, `APA`, `ACM`, `Springer`).
- `models/GenerationLog.js` — Audit trail for paper generation, section regeneration, citation suggestion, exports, and plagiarism checks.
- `models/PlagiarismReport.js` — Persisted originality/similarity scan reports with matched sources, section breakdowns, and internal repetition findings.
- `schemas/paper.schema.json` — MongoDB `$jsonSchema` validator applied during migrations.
- `schemas/plagiarismReport.schema.json` — MongoDB `$jsonSchema` validator for `plagiarism_reports`.
- `migrations/001_init_indexes.js` — Creates/updates collection validators and syncs indexes for all collections.
- `seed/` — Idempotent seed runner (`seed.js`) plus `templates.json` (5 blueprints), `samplePapers.json` (3 realistic sample papers), and `referenceCorpus.json` (baseline similarity corpus).

## Commands

Run from the repository root (or inside `database/`):

```bash
npm run migrate --workspace=database
npm run seed --workspace=database
```

Both scripts read `MONGODB_URI` from environment (defaults to `mongodb://127.0.0.1:27017/auto_researchpaper_maker`).

## Model Static Helpers

- `Paper.countByStatus()` — Aggregates manuscript counts grouped by lifecycle status.
- `Template.findByFormat(format)` — Lists templates sorted alphabetically for a given venue format.
- `GenerationLog.findRecent(limit)` — Fetches latest generation/export/check activity logs (capped at 100).
- `PlagiarismReport.findByRisk(riskLevel, limit)` — Queries saved plagiarism reports by `'low'`, `'moderate'`, or `'high'` risk.
