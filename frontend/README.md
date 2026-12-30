# Frontend (`@scholarforge/frontend`)

React 18 + Vite editorial workspace for ScholarForge.

## Views

- **Studio** — Split-pane research paper maker with:
  - Left paper library rail (search, status filter, create/delete)
  - **Setup & Generate** brief composer (domain, template, tone, target depth, keywords, contributions, authors)
  - **Sections Editor** (reorder, add/remove, lock to prevent regeneration, refine individual section)
  - **References Manager** (IEEE/APA/ACM preview, BibTeX view & copy, auto-suggest stubs)
  - **Live Paper Preview** (1-column / 2-column academic sheet, inline table rendering, LaTeX/Markdown/BibTeX export modal, Print/PDF)
- **Library** — Card grid overview with drafted word count, citation counts, and status metrics.
- **Templates** — Browse venue blueprints loaded from the backend API and start a pre-configured draft.

## Development

The Vite dev server runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5001`.

```bash
npm run dev --workspace=frontend
npm run build --workspace=frontend
```
