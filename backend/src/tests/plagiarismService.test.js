import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzePlagiarism,
  loadReferenceCorpus,
  round1,
  tokenize,
} from '../services/plagiarismService.js';

describe('plagiarismService unit tests', () => {
  test('round1 rounds decimals to one place accurately', () => {
    assert.equal(round1(12.34), 12.3);
    assert.equal(round1(12.36), 12.4);
    assert.equal(round1(0), 0);
  });

  test('tokenize normalizes case, punctuation, and markdown table separators', () => {
    const tokens = tokenize('Hello, WORLD! | --- | --- | Alpha-Beta 2026.');
    assert.deepEqual(tokens, ['hello', 'world', 'alpha-beta', '2026']);
  });

  test('loadReferenceCorpus returns non-empty baseline passages', () => {
    const corpus = loadReferenceCorpus();
    assert.ok(Array.isArray(corpus));
    assert.ok(corpus.length >= 4);
    assert.ok(corpus.every((entry) => entry.id && entry.title && entry.content));
  });

  test('analyzePlagiarism handles empty corpus and clamps ngramSize', () => {
    const report = analyzePlagiarism({
      title: 'Clamping Test',
      text: 'Unique oceanographic salinity readings recorded from autonomous buoys across southern currents.',
      libraryPapers: [],
      corpus: [],
      ngramSize: 2,
    });
    assert.equal(report.ngramSize, 3);
    assert.equal(report.similarityScore, 0);
    assert.equal(report.originalityScore, 100);
    assert.equal(report.riskLevel, 'low');
  });

  test('analyzePlagiarism never exceeds 100 percent when multiple sources overlap identically', () => {
    const text =
      'Consistent experimental setup isolates preprocessing artifacts from architectural variance during controlled evaluation runs.';
    const report = analyzePlagiarism({
      title: 'Overlap Cap Test',
      text,
      compareText: text,
      libraryPapers: [
        {
          id: 'dup-1',
          title: 'Duplicate Paper One',
          abstract: text,
          sections: [],
        },
        {
          id: 'dup-2',
          title: 'Duplicate Paper Two',
          abstract: text,
          sections: [],
        },
      ],
      corpus: [],
      ngramSize: 5,
    });
    assert.ok(report.similarityScore <= 100);
    assert.ok(report.originalityScore >= 0);
    assert.equal(report.similarityScore + report.originalityScore, 100);
    assert.equal(report.riskLevel, 'high');
  });
});
