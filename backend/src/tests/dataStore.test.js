import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { DataStore } from '../repositories/dataStore.js';

describe('DataStore memory repository unit tests', () => {
  test('supports full paper CRUD, filtering, stats, and plagiarism report lifecycle', async () => {
    const store = new DataStore();
    await store.init({ storageMode: 'memory' });

    const created = await store.createPaper({
      title: 'Memory Store Verification Study',
      domain: 'Software Engineering',
      format: 'ACM',
      status: 'draft',
      abstract: 'One two three four',
      keywords: ['testing'],
      sections: [{ id: 's1', heading: 'Intro', content: 'Five six seven', order: 0 }],
    });
    assert.equal(created.totalWordCount, 7);

    const filtered = await store.listPapers({ format: 'ACM', search: 'Verification' });
    assert.equal(filtered.length, 1);

    const stats = await store.getPaperStats();
    assert.ok(stats.totalPapers >= 4);
    assert.ok(stats.byFormat.ACM >= 1);

    const report = await store.savePlagiarismReport({
      paperId: created.id,
      paperTitle: created.title,
      sourceType: 'paper',
      checkedWordCount: 7,
      similarityScore: 0,
      originalityScore: 100,
      riskLevel: 'low',
    });
    assert.ok(report.id);

    const deletedReport = await store.deletePlagiarismReport(report.id);
    assert.equal(deletedReport, true);
    assert.equal(await store.getPlagiarismReportById(report.id), null);

    assert.equal(await store.deletePaper(created.id), true);
  });
});
