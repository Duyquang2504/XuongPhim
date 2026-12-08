import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apiTarget, proxyRequest } from '../src/server/upstream.mjs';

test('upstream HTTP errors, invalid JSON and API-level errors become 502', async () => {
  const original = globalThis.fetch;
  try {
    for (const response of [new Response('down', { status: 503 }), new Response('not-json'), Response.json({ status: false }), Response.json(null)]) {
      globalThis.fetch = async () => response;
      const result = await proxyRequest(new Request('http://local/api/phim/a-film'));
      assert.equal(result.status, 502);
      assert.equal(result.headers.has('cache-control'), false);
      assert.match((await result.json()).message, /Nguồn phim/);
    }
  } finally { globalThis.fetch = original; }
});

test('KKPhim endpoints and documented filters are forwarded with a bounded limit', () => {
  const url = apiTarget(new URL('http://local/api/v1/api/danh-sach/phim-bo?limit=1000&category=hanh-dong&country=han-quoc&year=2024&sort_field=year&sort_type=asc&sort_lang=vietsub&token=secret'));
  assert.equal(url.origin, 'https://phimapi.com');
  assert.equal(url.pathname, '/v1/api/danh-sach/phim-bo');
  assert.equal(url.searchParams.get('limit'), '64');
  assert.equal(url.searchParams.get('category'), 'hanh-dong');
  assert.equal(url.searchParams.get('sort_type'), 'asc');
  assert.equal(url.searchParams.has('token'), false);
  for (const path of ['/the-loai', '/quoc-gia', '/phim/a-film']) {
    const target = apiTarget(new URL('http://local/api' + path + '?page=99'));
    assert.equal(target.pathname, path);
    assert.equal(target.searchParams.has('page'), false);
  }
  assert.equal(apiTarget(new URL('http://local/api/films/search')), null);
  assert.equal(apiTarget(new URL('http://local/api/v1/api/danh-sach/unknown')), null);
});

test('missing KKPhim movie keeps 404 rather than becoming an upstream outage', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('not found', { status: 404 });
    assert.equal((await proxyRequest(new Request('http://local/api/phim/missing'))).status, 404);
  } finally { globalThis.fetch = original; }
});

test('configured origin is server-controlled and caller query cannot override it', () => {
  const url = apiTarget(new URL('http://local/api/v1/api/tim-kiem?keyword=đêm&page=999999&url=https://evil.test'), 'http://127.0.0.1:4010/api/');
  assert.equal(url.origin, 'http://127.0.0.1:4010');
  assert.equal(url.searchParams.get('page'), '10000');
  assert.equal(url.searchParams.has('url'), false);
});
