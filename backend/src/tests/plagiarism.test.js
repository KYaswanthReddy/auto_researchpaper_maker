import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../app.js';
import { DataStore } from '../repositories/dataStore.js';

describe('Plagiarism Checker API', () => {
  let server;
  let baseUrl;
  let samplePapers = [];
  let createdReportId;

  before(async () => {
    const dataStore = new DataStore();
    await dataStore.init({ storageMode: 'memory' });
    samplePapers = await dataStore.listPapers();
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

  test('POST /api/plagiarism/check validates short text and invalid ngramSize', async () => {
    const shortRes = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'too short' }),
    });
    assert.equal(shortRes.status, 400);

    const ngramRes = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'This paragraph contains plenty of words for validation testing purposes.',
        ngramSize: 12,
      }),
    });
    assert.equal(ngramRes.status, 400);
  });

  test('POST /api/plagiarism/check reports high originality on unique text', async () => {
    const res = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Fresh Volcanic Basalt Study',
        text: 'Basalt lava flows observed near the eastern archipelago exhibit distinctive olivine crystal clustering across cooled columnar fractures measured during quarterly geological surveys.',
      }),
    });
    assert.equal(res.status, 201);
    const { report } = await res.json();
    assert.ok(report.id);
    assert.equal(report.riskLevel, 'low');
    assert.ok(report.originalityScore >= 90);
    assert.equal(report.matches.length, 0);
    createdReportId = report.id;
  });

  test('POST /api/plagiarism/check detects overlap against reference corpus and library', async () => {
    const target = samplePapers[0];
    const copiedSnippet = target.abstract.slice(0, 220);

    const res = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Copied Snippet Check',
        text: copiedSnippet,
        ngramSize: 5,
      }),
    });
    assert.equal(res.status, 201);
    const { report } = await res.json();
    assert.equal(report.riskLevel, 'high');
    assert.ok(report.similarityScore >= 60);
    assert.ok(report.matches.some((m) => m.sourceType === 'library' && m.sourceId === target.id));
  });

  test('POST /api/plagiarism/check supports custom compareText comparison', async () => {
    const shared =
      'Our evaluation protocol isolates preprocessing choices from model architecture to preserve reproducibility across ablation runs.';

    const res = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Side-by-side Check',
        text: shared,
        compareText: `${shared} Additional baseline metrics were gathered afterward.`,
      }),
    });
    assert.equal(res.status, 201);
    const { report } = await res.json();
    assert.ok(report.matches.some((m) => m.sourceType === 'comparison'));
    assert.ok(report.similarityScore >= 80);
  });

  test('POST /api/plagiarism/check excludes the active paper from matching itself', async () => {
    const target = samplePapers[0];
    const res = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paperId: target.id }),
    });
    assert.equal(res.status, 201);
    const { report } = await res.json();
    assert.equal(report.paperId, target.id);
    assert.ok(!report.matches.some((m) => m.sourceId === target.id));
    assert.ok(report.sectionBreakdown.length >= 4);
  });

  test('POST /api/plagiarism/check detects internal repeated phrases', async () => {
    const repeat = 'systematic evaluation across controlled benchmark settings ensures clear comparison';
    const res = await fetch(`${baseUrl}/api/plagiarism/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Repetition Test',
        text: `${repeat}. Afterwards we test more cases and find that ${repeat}.`,
      }),
    });
    assert.equal(res.status, 201);
    const { report } = await res.json();
    assert.ok(report.internalRepetition.repeatedPhraseCount >= 1);
    assert.ok(report.internalRepetition.phrases.length >= 1);
  });

  test('GET /api/plagiarism/reports lists and retrieves persisted reports', async () => {
    const listRes = await fetch(`${baseUrl}/api/plagiarism/reports?limit=10`);
    assert.equal(listRes.status, 200);
    const { reports } = await listRes.json();
    assert.ok(reports.length >= 4);

    const detailRes = await fetch(`${baseUrl}/api/plagiarism/reports/${createdReportId}`);
    assert.equal(detailRes.status, 200);
    const { report } = await detailRes.json();
    assert.equal(report.id, createdReportId);

    const missingRes = await fetch(`${baseUrl}/api/plagiarism/reports/nonexistent-id`);
    assert.equal(missingRes.status, 404);
  });

  test('GET /api/plagiarism/reports/:id/export returns markdown and json artifacts', async () => {
    const mdRes = await fetch(`${baseUrl}/api/plagiarism/reports/${createdReportId}/export?format=markdown`);
    assert.equal(mdRes.status, 200);
    const mdArtifact = await mdRes.json();
    assert.ok(mdArtifact.filename.endsWith('.md'));
    assert.ok(mdArtifact.content.includes('# Plagiarism & Originality Report'));

    const jsonRes = await fetch(`${baseUrl}/api/plagiarism/reports/${createdReportId}/export?format=json`);
    assert.equal(jsonRes.status, 200);
    const jsonArtifact = await jsonRes.json();
    assert.ok(jsonArtifact.filename.endsWith('.json'));
    const parsed = JSON.parse(jsonArtifact.content);
    assert.equal(parsed.id, createdReportId);
  });

  test('DELETE /api/plagiarism/reports/:id deletes a report and returns 404 afterward', async () => {
    const delRes = await fetch(`${baseUrl}/api/plagiarism/reports/${createdReportId}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    const body = await delRes.json();
    assert.equal(body.deleted, true);

    const missingRes = await fetch(`${baseUrl}/api/plagiarism/reports/${createdReportId}`);
    assert.equal(missingRes.status, 404);

    const delAgainRes = await fetch(`${baseUrl}/api/plagiarism/reports/${createdReportId}`, {
      method: 'DELETE',
    });
    assert.equal(delAgainRes.status, 404);
  });
});
