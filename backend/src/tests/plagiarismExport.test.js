import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPlagiarismReportArtifact,
  formatPlagiarismReportMarkdown,
} from '../services/plagiarismExport.js';

const SAMPLE_REPORT = {
  paperTitle: 'Distributed Consensus Draft',
  originalityScore: 82.5,
  similarityScore: 17.5,
  riskLevel: 'moderate',
  checkedWordCount: 410,
  ngramSize: 5,
  comparedSourceCount: 6,
  summary: 'Moderate overlap detected against baseline corpus.',
  matches: [
    {
      sourceTitle: 'Baseline Corpus: Scholarly Methods',
      sourceType: 'corpus',
      similarityPercent: 17.5,
      jaccardPercent: 9.2,
      cosinePercent: 28.4,
      overlapCount: 4,
      matchedPhrases: [{ phrase: 'accurate attribution of prior work', sectionHeading: 'Introduction' }],
    },
  ],
  sectionBreakdown: [
    { heading: 'Introduction', originalityScore: 80, similarityScore: 20, wordCount: 180 },
  ],
  internalRepetition: {
    repeatedPhraseCount: 1,
    phrases: [{ phrase: 'consensus protocol under partial synchrony', count: 2, sections: ['Introduction'] }],
  },
};

describe('plagiarismExport unit tests', () => {
  test('formatPlagiarismReportMarkdown includes scores, matches, sections, and repetition', () => {
    const md = formatPlagiarismReportMarkdown(SAMPLE_REPORT);
    assert.ok(md.includes('**Originality Score:** 82.5%'));
    assert.ok(md.includes('## Matched Sources'));
    assert.ok(md.includes('accurate attribution of prior work'));
    assert.ok(md.includes('## Section Breakdown'));
    assert.ok(md.includes('## Internal Repetition'));
  });

  test('buildPlagiarismReportArtifact produces markdown and json filenames and mime types', () => {
    const md = buildPlagiarismReportArtifact(SAMPLE_REPORT, 'markdown');
    assert.equal(md.filename, 'plagiarism-distributed-consensus-draft.md');
    assert.ok(md.mimeType.includes('text/markdown'));

    const json = buildPlagiarismReportArtifact(SAMPLE_REPORT, 'json');
    assert.equal(json.filename, 'plagiarism-distributed-consensus-draft.json');
    assert.equal(JSON.parse(json.content).riskLevel, 'moderate');
  });
});
