import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { Paper, Template, GenerationLog, PlagiarismReport } from '../index.js';

describe('@scholarforge/database Mongoose models', () => {
  test('Paper schema validates required title and format enum', async () => {
    const valid = new Paper({
      title: 'Schema Validation Manuscript',
      domain: 'Computer Science & AI',
      format: 'IEEE',
      abstract: 'Short abstract test',
    });
    await valid.validate();

    const invalid = new Paper({ title: 'X', format: 'INVALID' });
    await assert.rejects(() => invalid.validate());
  });

  test('Template, GenerationLog, and PlagiarismReport validate cleanly', async () => {
    await new Template({
      key: 'test-template',
      name: 'Test Blueprint',
      format: 'APA',
      category: 'Testing',
      description: 'Validates template schema fields.',
    }).validate();

    await new GenerationLog({
      paperTitle: 'Test Paper',
      action: 'plagiarism-check',
    }).validate();

    await new PlagiarismReport({
      paperTitle: 'Test Paper',
      sourceType: 'paper',
      checkedWordCount: 150,
      similarityScore: 8.5,
      originalityScore: 91.5,
      riskLevel: 'low',
    }).validate();
  });
});
