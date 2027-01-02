# Backend (`@scholarforge/backend`)

Express REST API powering ScholarForge. Uses `@scholarforge/database` for Mongoose persistence.

## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health & database storage mode (`mongodb` or `memory`) |
| `GET` | `/api/templates` | List seeded academic templates |
| `GET` | `/api/papers` | List papers (supports `?search=`, `?status=`, `?format=`) |
| `GET` | `/api/papers/stats` | Aggregated counts by status, format, total words, and references |
| `GET` | `/api/papers/logs` | Recent generation and export activity logs |
| `POST` | `/api/papers` | Create a blank or custom paper |
| `POST` | `/api/papers/generate` | Synthesize a full structured research paper draft |
| `GET` | `/api/papers/:id` | Fetch a single paper |
| `PUT` / `PATCH` | `/api/papers/:id` | Update paper fields, sections, references, or metadata |
| `DELETE` | `/api/papers/:id` | Delete a paper |
| `POST` | `/api/papers/:id/sections/:sectionId/regenerate` | Regenerate a single section with optional instruction |
| `POST` | `/api/papers/:id/references/suggest` | Append placeholder citation stubs flagged for verification |
| `GET` | `/api/papers/:id/export?format=latex\|markdown\|bibtex` | Export `.tex`, `.md`, or `.bib` (`&download=true` streams attachment) |
| `POST` | `/api/plagiarism/check` | Analyze a saved paper (`paperId`) or raw text (`text`, optional `compareText`, `ngramSize`) |
| `GET` | `/api/plagiarism/reports` | List persisted plagiarism reports (supports `?paperId=` and `?limit=`) |
| `GET` | `/api/plagiarism/reports/:id` | Fetch a single saved plagiarism report |
| `GET` | `/api/plagiarism/reports/:id/export?format=markdown\|json` | Export a saved plagiarism report (`&download=true` streams attachment) |
| `DELETE` | `/api/plagiarism/reports/:id` | Delete a saved plagiarism report |

## Scripts

```bash
npm run dev --workspace=backend
npm run start --workspace=backend
npm test --workspace=backend
```

See `.env.example` for port, CORS, `MONGODB_URI`, and `STORAGE_MODE` options.
