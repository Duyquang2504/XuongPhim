import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nguoncTarget, nguoncErrorCode, requestNguonc } from '../src/server/nguonc-upstream.mjs';

test('production configuration accepts origins or API bases without duplicating /api', () => {
  for (const base of ['https://phim.nguonc.com', ' https://phim.nguonc.com/ ', 'https://phim.nguonc.com/api', 'https://phim.nguonc.com/api/']) {
    assert.equal(nguoncTarget('film/demo', base).href, 'https://phim.nguonc.com/api/film/demo');
  }
  assert.equal(nguoncTarget('films/search?keyword=a+b&page=2').searchParams.get('keyword'), 'a b');
});
test('fresh diagnostics bypass cache and preserve deployment error categories', async () => {
  let options;
  const data = await requestNguonc('films/search', undefined, { fresh: true, fetchImpl: async (_url, config) => { options = config; return Response.json({ status: 'success', items: [] }); } });
  assert.equal(data.status, 'success');
  assert.equal(options.cache, 'no-store');
  assert.equal(options.next, undefined);
  assert.equal(nguoncErrorCode({ cause: { code: 'ENOTFOUND' } }), 'ENOTFOUND');
  assert.equal(nguoncErrorCode({ name: 'TimeoutError' }), 'TIMEOUT');
});
