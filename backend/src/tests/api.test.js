import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { DataStore } from '../repositories/dataStore.js';

describe('ScholarForge API', () => {
  let server;
  let baseUrl;
  let createdPaperId;

  before(async () => {
    const dataStore = new DataStore();
    await dataStore.init({ storageMode: 'memory' });
    const app = createApp(dataStore, { disableRequestLogs: true });

    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  test('GET /api/health returns healthy status and storage metadata', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.database.mode, 'memory');
  });

  test('GET /api/templates returns seeded academic templates', async () => {
    const res = await fetch(`${baseUrl}/api/templates`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.templates));
    assert.ok(body.templates.length >= 5);
    assert.ok(body.templates.some((t) => t.key === 'ieee-conference'));
  });

  test('POST /api/papers/generate validates title length', async () => {
    const res = await fetch(`${baseUrl}/api/papers/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'AI' }),
    });
    assert.equal(res.status, 400);
  });

  test('POST /api/papers/generate creates a structured paper draft', async () => {
    const res = await fetch(`${baseUrl}/api/papers/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Graph Neural Architectures for Traffic Anomaly Detection',
        domain: 'Computer Science & AI',
        format: 'IEEE',
        keywords: ['graph neural networks', 'traffic forecasting', 'anomaly detection'],
        authors: [{ name: 'Test Author', affiliation: 'Research Lab' }],
        metadata: {
          templateKey: 'ieee-conference',
          problemStatement: 'sensor noise degrades real-time congestion alerts across urban networks',
          methodologyNotes: 'temporal graph attention coupled with reconstruction-based scoring',
          contributions: ['Temporal graph encoder', 'Low-latency scoring benchmark'],
          tone: 'concise-technical',
          targetLength: 'standard',
        },
      }),
    });

    assert.equal(res.status, 201);
    const { paper } = await res.json();
    assert.ok(paper.id);
    assert.equal(paper.status, 'generated');
    assert.ok(paper.abstract.length > 50);
    assert.ok(paper.sections.length >= 6);
    assert.ok(paper.totalWordCount > 200);
    createdPaperId = paper.id;
  });

  test('POST /api/papers/:id/sections/:sectionId/regenerate updates one section only', async () => {
    const detailRes = await fetch(`${baseUrl}/api/papers/${createdPaperId}`);
    const { paper: beforePaper } = await detailRes.json();
    const targetSection = beforePaper.sections[0];

    const res = await fetch(
      `${baseUrl}/api/papers/${createdPaperId}/sections/${targetSection.id}/regenerate`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ instruction: 'emphasize concise phrasing' }),
      }
    );

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.section.content.includes('Refinement focus applied'));
    assert.equal(body.paper.sections[1].content, beforePaper.sections[1].content);
  });

  test('POST /api/papers/:id/references/suggest appends flagged references', async () => {
    const res = await fetch(`${baseUrl}/api/papers/${createdPaperId}/references/suggest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: 2 }),
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.added.length, 2);
    assert.equal(body.added[0].suggested, true);
    assert.ok(body.paper.references.length >= 2);
  });

  test('GET /api/papers/:id/export generates LaTeX, Markdown, and BibTeX', async () => {
    for (const [format, expectedSnippet, expectedExt] of [
      ['latex', '\\documentclass', '.tex'],
      ['markdown', '# Graph Neural Architectures', '.md'],
      ['bibtex', '@', '.bib'],
    ]) {
      const res = await fetch(`${baseUrl}/api/papers/${createdPaperId}/export?format=${format}`);
      assert.equal(res.status, 200);
      const artifact = await res.json();
      assert.ok(artifact.filename.endsWith(expectedExt));
      assert.ok(artifact.content.includes(expectedSnippet));
    }
  });

  test('PATCH and DELETE /api/papers/:id update and remove the paper', async () => {
    const patchRes = await fetch(`${baseUrl}/api/papers/${createdPaperId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'ready' }),
    });
    assert.equal(patchRes.status, 200);
    const { paper } = await patchRes.json();
    assert.equal(paper.status, 'ready');

    const delRes = await fetch(`${baseUrl}/api/papers/${createdPaperId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const checkRes = await fetch(`${baseUrl}/api/papers/${createdPaperId}`);
    assert.equal(checkRes.status, 404);
  });

  test('GET /api/papers/stats returns aggregated library metrics', async () => {
    const res = await fetch(`${baseUrl}/api/papers/stats`);
    assert.equal(res.status, 200);
    const { stats } = await res.json();
    assert.ok(stats.totalPapers >= 3);
    assert.ok(stats.totalWords > 0);
    assert.equal(typeof stats.byStatus.draft, 'number');
    assert.equal(typeof stats.byFormat.IEEE, 'number');
  });
});
