import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler, HttpError, notFoundHandler } from '../middleware/errorHandler.js';

function createMockRes() {
  const res = { statusCode: 200, payload: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.payload = data;
    return res;
  };
  return res;
}

describe('errorHandler middleware unit tests', () => {
  test('notFoundHandler returns 404 with method and URL', () => {
    const res = createMockRes();
    notFoundHandler({ method: 'GET', originalUrl: '/api/missing' }, res);
    assert.equal(res.statusCode, 404);
    assert.ok(res.payload.error.includes('GET /api/missing'));
  });

  test('errorHandler handles HttpError, CastError, and ValidationError', () => {
    const res1 = createMockRes();
    errorHandler(new HttpError(422, 'Unprocessable', ['bad field']), {}, res1, () => {});
    assert.equal(res1.statusCode, 422);
    assert.deepEqual(res1.payload.details, ['bad field']);

    const res2 = createMockRes();
    errorHandler({ name: 'CastError', path: '_id' }, {}, res2, () => {});
    assert.equal(res2.statusCode, 400);

    const res3 = createMockRes();
    errorHandler(
      { name: 'ValidationError', errors: { title: { message: 'Title required' } } },
      {},
      res3,
      () => {}
    );
    assert.equal(res3.statusCode, 400);
    assert.deepEqual(res3.payload.details, ['Title required']);
  });
});
