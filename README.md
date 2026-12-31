# ScholarForge — Automated Research Paper Maker (MERN)

A full-stack **MERN** (MongoDB, Express, React, Node.js) web application for drafting, structuring, previewing, managing citations, and exporting automated research papers across IEEE, APA, ACM, and Springer formats.

## Architecture

This repository uses npm workspaces with **three separate folders**:

```
auto_researchpaper_maker/
├── frontend/     # React 18 + Vite editorial studio UI (port 5173)
├── backend/      # Express REST API, synthesis engine, & exporters (port 5001)
└── database/     # MongoDB Mongoose schemas, $jsonSchema validator, migrations, & seeds
```

- **`database/`** — Defines the canonical MongoDB layer (`Paper`, `Template`, and `GenerationLog` models), connection manager, `$jsonSchema` validation rules, index migration script, and idempotent sample seed data.
- **`backend/`** — Exposes REST endpoints for paper CRUD, automated full-draft synthesis, locked-section regeneration, reference suggestion, template listing, and LaTeX/Markdown/BibTeX export.
- **`frontend/`** — Provides the **ScholarForge Studio**, **Manuscript Library**, and **Academic Templates** views with real-time single/two-column preview, inline markdown table rendering, and print-to-PDF stylesheets.

## Quick Start

### 1. Install Dependencies

Requires **Node.js >= 20**.

```bash
npm install
```

### 2. Configure Environment (optional)

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Set `MONGODB_URI` in `backend/.env` to connect to a local `mongod` instance or MongoDB Atlas cluster.

> **MongoDB Fallback Note:** When `STORAGE_MODE=auto` and `ALLOW_MEMORY_FALLBACK=true` (the default in `backend/.env.example`), if MongoDB is not running locally the backend transparently boots with the seeded in-memory preview store and marks the header badge as **Preview Store**. Set `ALLOW_MEMORY_FALLBACK=false` or `STORAGE_MODE=mongodb` to enforce strict MongoDB persistence.

### 3. Migrate & Seed MongoDB (when MongoDB is running)

```bash
npm run migrate
npm run seed
```

### 4. Run Backend & Frontend

In two terminals:

```bash
npm run dev:backend   # http://localhost:5001
npm run dev:frontend  # http://localhost:5173
```

### 5. Test & Build

```bash
npm test              # Runs backend API integration tests (node --test)
npm run build         # Builds production frontend bundle into frontend/dist
```

## Key Features

- **Automated Paper Generation** — Converts a structured brief (title, domain, template, tone, target length, problem statement, methodology notes, dataset, metrics, keywords, contributions, authors) into a complete, section-aligned manuscript draft.
- **Section-Level Locking & Refinement** — Edit, reorder, add/remove, lock, or regenerate individual sections with refinement instructions without overwriting locked prose.
- **Bibliography & Citation Manager** — Add citations, switch between IEEE/APA/ACM styles, copy BibTeX, or append suggested placeholder references explicitly flagged for DOI verification.
- **Live Academic Preview & Exports** — Switch between single-column and two-column IEEE-style sheets, render markdown tables inline, export `.tex` (LaTeX), `.md` (Markdown), `.bib` (BibTeX), or print to PDF cleanly.
- **Plagiarism & Originality Checker** — Prominent Studio and Library cards plus a full checker tab scoring active manuscripts or pasted text with n-gram overlap, TF cosine similarity, per-section breakdowns, internal repetition detection, custom comparison text, and persisted report history. *(Checks against local library manuscripts, a curated reference corpus, and pasted sources — not a live web crawl.)*

## License

MIT
