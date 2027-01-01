import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  generatePaperDraft,
  regenerateSingleSection,
  suggestReferencesForPaper,
} from '../services/paperGenerator.js';

describe('paperGenerator unit tests', () => {
  test('generatePaperDraft preserves locked sections during regeneration', () => {
    const lockedContent = 'Custom locked introduction text that must not change.';
    const draft = generatePaperDraft({
      title: 'Edge Compression Study',
      domain: 'Computer Science & AI',
      format: 'IEEE',
      keywords: ['pruning', 'quantization'],
      existingSections: [
        {
          id: 'sec-locked',
          heading: 'Introduction',
          content: lockedContent,
          order: 0,
          locked: true,
        },
      ],
      metadata: { targetLength: 'extended', tone: 'concise-technical' },
    });

    const intro = draft.sections.find((s) => s.heading === 'Introduction');
    assert.equal(intro.content, lockedContent);
    assert.equal(intro.locked, true);
    assert.equal(draft.metadata.generationCount, 1);
  });

  test('regenerateSingleSection returns null for unknown sectionId and updates matched section', () => {
    const draft = generatePaperDraft({ title: 'Sensor Fusion Paper', format: 'ACM' });
    assert.equal(regenerateSingleSection(draft, 'missing-id', 'concise'), null);

    const target = draft.sections[0];
    const result = regenerateSingleSection(draft, target.id, 'emphasize rigor');
    assert.ok(result.updatedSection.content.includes('emphasize rigor'));
    assert.equal(result.sections[1].content, draft.sections[1].content);
  });

  test('suggestReferencesForPaper avoids duplicates and flags stubs for verification', () => {
    const draft = generatePaperDraft({
      title: 'Autonomous Navigation Study',
      domain: 'Robotics',
      keywords: ['slam', 'lidar'],
    });
    const firstBatch = suggestReferencesForPaper(draft, 2);
    assert.equal(firstBatch.length, 2);
    assert.ok(firstBatch.every((r) => r.suggested === true));

    const secondBatch = suggestReferencesForPaper({ ...draft, references: firstBatch }, 2);
    const titles = new Set(firstBatch.map((r) => r.title));
    assert.ok(secondBatch.every((r) => !titles.has(r.title)));
  });
});
