import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nguoncTarget, nguoncErrorCode, nguoncErrorDetails, requestNguonc } from '../src/server/nguonc-upstream.mjs';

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
  assert.equal(options.headers['User-Agent'], 'XuongPhim/1.0');
  assert.equal(options.next, undefined);
  assert.equal(nguoncErrorCode({ cause: { code: 'ENOTFOUND' } }), 'ENOTFOUND');
  assert.equal(nguoncErrorCode({ name: 'TimeoutError' }), 'TIMEOUT');
});

test('403 diagnostics identify response headers without exposing response bodies', async () => {
  const originalError = console.error;
  console.error = () => {};
  try {
    await assert.rejects(requestNguonc('films/search', undefined, { fetchImpl: async () => new Response('private response', { status: 403, headers: { server: 'cloudflare', 'content-type': 'text/html', 'cf-mitigated': 'challenge' } }) }), error => {
      assert.equal(nguoncErrorCode(error), 'HTTP_403');
      assert.deepEqual(nguoncErrorDetails(error), { httpStatus: 403, server: 'cloudflare', contentType: 'text/html', protection: 'challenge' });
      assert.equal(JSON.stringify(nguoncErrorDetails(error)).includes('private response'), false);
      return true;
    });
  } finally { console.error = originalError; }
});
