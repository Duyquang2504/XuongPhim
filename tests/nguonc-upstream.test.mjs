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

test('search uses the documented compatibility POST after a GET 403', async () => {
  const calls = [];
  const data = await requestNguonc('films/search?keyword=hello+world&page=2', undefined, { fetchImpl: async (url, options) => {
    calls.push({ url: url.href, options });
    return calls.length === 1 ? new Response('Forbidden', { status: 403 }) : Response.json({ status: 'success', items: [] });
  } });
  assert.equal(data.status, 'success');
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, 'https://phim.nguonc.com/api/film/search');
  assert.equal(calls[1].options.method, 'POST');
  assert.equal(new URLSearchParams(calls[1].options.body).get('keyword'), 'hello world');
  assert.equal(new URLSearchParams(calls[1].options.body).get('page'), '2');
});

test('rate limits and detail errors never trigger a search fallback', async () => {
  const log = console.error;
  console.error = () => {};
  try {
    for (const [path, status] of [['films/search?keyword=test', 429], ['film/test', 403]]) {
      let calls = 0;
      await assert.rejects(requestNguonc(path, undefined, { fetchImpl: async () => { calls++; return new Response('', { status }); } }));
      assert.equal(calls, 1);
    }
  } finally { console.error = log; }
});
