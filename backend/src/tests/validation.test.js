import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeStringList,
  validateGenerateInput,
  validatePaperPayload,
} from '../middleware/validatePaper.js';
import { validatePlagiarismInput } from '../middleware/validatePlagiarism.js';

function runMiddleware(fn, body) {
  return new Promise((resolve) => {
    fn({ body }, {}, (err) => resolve(err || null));
  });
}

describe('validation middleware unit tests', () => {
  test('normalizeStringList handles arrays, comma strings, and invalid values', () => {
    assert.deepEqual(normalizeStringList([' a ', '', 'b']), ['a', 'b']);
    assert.deepEqual(normalizeStringList('one, two , , three'), ['one', 'two', 'three']);
    assert.deepEqual(normalizeStringList(null), []);
  });

  test('validateGenerateInput rejects short title and invalid format', async () => {
    const errTitle = await runMiddleware(validateGenerateInput, { title: 'Hi' });
    assert.equal(errTitle.statusCode, 400);

    const errFmt = await runMiddleware(validateGenerateInput, {
      title: 'Valid Paper Title',
      format: 'UNKNOWN',
    });
    assert.equal(errFmt.statusCode, 400);

    const ok = await runMiddleware(validateGenerateInput, {
      title: 'Valid Paper Title',
      format: 'IEEE',
    });
    assert.equal(ok, null);
  });

  test('validatePaperPayload checks status enum and validatePlagiarismInput checks bounds', async () => {
    const badStatus = await runMiddleware(validatePaperPayload, { status: 'archived' });
    assert.equal(badStatus.statusCode, 400);

    const shortText = await runMiddleware(validatePlagiarismInput, { text: 'short' });
    assert.equal(shortText.statusCode, 400);

    const validText = await runMiddleware(validatePlagiarismInput, {
      text: 'This is a sufficiently long scholarly sentence for validation.',
      ngramSize: 5,
    });
    assert.equal(validText, null);
  });
});
