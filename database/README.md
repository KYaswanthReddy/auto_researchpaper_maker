# Database (`@scholarforge/database`)

Standalone MongoDB data layer built with **Mongoose 9**, imported directly by `backend/`.

## Contents

- `config/db.js` — Connection helper (`connectDatabase`, `disconnectDatabase`, `getConnectionState`, `isDatabaseConnected`).
- `models/Paper.js` — Research paper schema (authors, ordered sections with word-count pre-save hook, references, generation metadata, full-text and compound indexes).
- `models/Template.js` — Venue blueprint schema (`IEEE`, `APA`, `ACM`, `Springer`).
- `models/GenerationLog.js` — Audit trail for paper generation, section regeneration, citation suggestion, and exports.
- `schemas/paper.schema.json` — MongoDB `$jsonSchema` validator applied during migrations.
- `migrations/001_init_indexes.js` — Creates/updates the `papers` validator and syncs collection indexes.
- `seed/` — Idempotent seed runner (`seed.js`) plus `templates.json` (5 blueprints) and `samplePapers.json` (3 realistic sample papers).

## Commands

Run from the repository root (or inside `database/`):

```bash
npm run migrate --workspace=database
npm run seed --workspace=database
```

Both scripts read `MONGODB_URI` from environment (defaults to `mongodb://127.0.0.1:27017/auto_researchpaper_maker`).
