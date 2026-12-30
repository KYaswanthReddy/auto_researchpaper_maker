import { HttpError } from './errorHandler.js';

const VALID_FORMATS = new Set(['IEEE', 'APA', 'ACM', 'Springer']);
const VALID_STATUSES = new Set(['draft', 'generated', 'in-review', 'ready']);
const VALID_TONES = new Set(['formal-academic', 'concise-technical', 'survey-review']);
const VALID_LENGTHS = new Set(['short', 'standard', 'extended']);

export function normalizeStringList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export function validateGenerateInput(req, _res, next) {
  const { title, format, metadata } = req.body || {};
  if (!title || String(title).trim().length < 3) {
    return next(new HttpError(400, 'Please provide a paper title with at least 3 characters.'));
  }
  if (format && !VALID_FORMATS.has(format)) {
    return next(new HttpError(400, `Unsupported format "${format}". Use IEEE, APA, ACM, or Springer.`));
  }
  if (metadata?.tone && !VALID_TONES.has(metadata.tone)) {
    return next(new HttpError(400, `Unsupported tone "${metadata.tone}".`));
  }
  if (metadata?.targetLength && !VALID_LENGTHS.has(metadata.targetLength)) {
    return next(new HttpError(400, `Unsupported target length "${metadata.targetLength}".`));
  }
  next();
}

export function validatePaperPayload(req, _res, next) {
  const body = req.body || {};
  const errors = [];

  if (body.title !== undefined && String(body.title).trim().length < 3) {
    errors.push('Title must be at least 3 characters.');
  }
  if (body.format !== undefined && !VALID_FORMATS.has(body.format)) {
    errors.push(`Format must be one of: ${[...VALID_FORMATS].join(', ')}.`);
  }
  if (body.status !== undefined && !VALID_STATUSES.has(body.status)) {
    errors.push(`Status must be one of: ${[...VALID_STATUSES].join(', ')}.`);
  }

  if (errors.length > 0) {
    return next(new HttpError(400, 'Invalid paper payload', errors));
  }
  next();
}
