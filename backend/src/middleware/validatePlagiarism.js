import { HttpError } from './errorHandler.js';

export function validatePlagiarismInput(req, _res, next) {
  const { paperId, text, ngramSize } = req.body || {};

  if (!paperId && (!text || String(text).trim().length < 20)) {
    return next(
      new HttpError(400, 'Provide either a paperId or at least 20 characters of text to analyze.')
    );
  }

  if (ngramSize !== undefined) {
    const num = Number(ngramSize);
    if (!Number.isInteger(num) || num < 3 || num > 8) {
      return next(new HttpError(400, 'ngramSize must be an integer between 3 and 8.'));
    }
  }

  next();
}
