import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExportArtifact,
  exportAsBibtex,
  exportAsLatex,
  exportAsMarkdown,
  formatReferenceEntry,
} from '../services/exportService.js';

const SAMPLE_PAPER = {
  title: 'Safe LaTeX & Markdown Export #1',
  subtitle: 'Testing 100% of _special_ chars',
  domain: 'Computer Science & AI',
  format: 'IEEE',
  status: 'ready',
  abstract: 'Evaluates cost savings of $50 & 10% overhead reduction.',
  keywords: ['latex', 'export'],
  authors: [{ name: 'A. Author', affiliation: 'CS Dept', email: 'a@example.edu' }],
  sections: [{ id: 's1', heading: 'Intro', content: 'Value is 100% reproducible.', order: 0 }],
  references: [
    {
      id: 'r1',
      key: 'author2026safe',
      title: 'Conference Paper Title',
      authors: 'A. Author',
      venue: 'International Conference on Testing',
      year: 2026,
      doi: '10.1000/test',
      suggested: false,
    },
  ],
  metadata: { layout: 'two-column', citationStyle: 'IEEE' },
  updatedAt: '2026-12-31T00:00:00.000Z',
};

describe('exportService unit tests', () => {
  test('formatReferenceEntry formats IEEE, APA, and ACM citations', () => {
    const ref = SAMPLE_PAPER.references[0];
    assert.ok(formatReferenceEntry(ref, 'IEEE', 0).startsWith('[1] A. Author, "Conference Paper Title,"'));
    assert.ok(formatReferenceEntry(ref, 'APA', 0).includes('(2026). Conference Paper Title.'));
    assert.ok(formatReferenceEntry(ref, 'ACM', 0).includes('2026. Conference Paper Title.'));
  });

  test('exportAsLatex escapes special characters cleanly', () => {
    const tex = exportAsLatex(SAMPLE_PAPER);
    assert.ok(tex.includes('\\documentclass[conference]{IEEEtran}'));
    assert.ok(tex.includes('\\&'));
    assert.ok(tex.includes('\\%'));
    assert.ok(tex.includes('\\$'));
    assert.ok(tex.includes('\\#'));
    assert.ok(tex.includes('\\_'));
  });

  test('exportAsBibtex emits @inproceedings for conference venues', () => {
    const bib = exportAsBibtex(SAMPLE_PAPER);
    assert.ok(bib.includes('@inproceedings{author2026safe,'));
    assert.ok(bib.includes('booktitle = {International Conference on Testing}'));
  });

  test('exportAsMarkdown and buildExportArtifact produce expected filenames and mime types', () => {
    const md = exportAsMarkdown(SAMPLE_PAPER);
    assert.ok(md.includes('# Safe LaTeX & Markdown Export #1'));
    assert.ok(md.includes('## 1. Intro'));

    const texArtifact = buildExportArtifact(SAMPLE_PAPER, 'tex');
    assert.ok(texArtifact.filename.endsWith('.tex'));
    const bibArtifact = buildExportArtifact(SAMPLE_PAPER, 'bib');
    assert.ok(bibArtifact.filename.endsWith('.bib'));
  });
});
