export function nguoncTarget(path, base = 'https://phim.nguonc.com') {
  const url = new URL(base.trim());
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid NguonC API protocol');
  url.search = ''; url.hash = '';
  const prefix = url.pathname.replace(/\/+$/, '');
  url.pathname = (prefix.endsWith('/api') ? prefix : prefix + '/api') + '/';
  return new URL(path, url);
}

export function nguoncErrorCode(error) {
  if (error?.code) return error.code;
  if (error?.name === 'TimeoutError' || error?.name === 'AbortError') return 'TIMEOUT';
  return error?.cause?.code || 'NETWORK_ERROR';
}

export function nguoncErrorDetails(error) {
  return error?.upstream || null;
}

export async function requestNguonc(path, base, { fresh = false, fetchImpl = fetch, searchMethod = 'auto' } = {}) {
  const target = nguoncTarget(path, base);
  try {
    const search = /\/films\/search$/.test(target.pathname);
    const config = {
      headers: { Accept: 'application/json', 'User-Agent': 'XuongPhim/1.0' }, signal: AbortSignal.timeout(15000),
      ...(fresh ? { cache: 'no-store' } : { next: { revalidate: 60 } }),
    };
    const postSearch = () => fetchImpl(nguoncTarget('film/search', base), {
      ...config, signal: AbortSignal.timeout(15000), method: 'POST',
      headers: { ...config.headers, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ keyword: target.searchParams.get('keyword') || '', page: target.searchParams.get('page') || '1' }).toString(),
    });
    let response = search && searchMethod === 'post' ? await postSearch() : await fetchImpl(target, config);
    // /api explicitly documents POST /film/search for legacy integrations.
    // Only search has this alternate endpoint; never retry rate-limit failures.
    if (search && searchMethod === 'auto' && response.status === 403) response = await postSearch();
    if (response.status === 404) return null;
    if (!response.ok) throw Object.assign(new Error('NguồnC hiện chưa phản hồi.'), {
      code: `HTTP_${response.status}`, httpStatus: response.status,
      upstream: { httpStatus: response.status, server: response.headers.get('server'), contentType: response.headers.get('content-type'), protection: response.headers.get('cf-mitigated') },
    });
    let data;
    try { data = await response.json(); }
    catch { throw Object.assign(new Error('NguồnC không trả về JSON.'), { code: 'INVALID_JSON', httpStatus: response.status }); }
    if (data?.status !== 'success') throw Object.assign(new Error('NguồnC trả về dữ liệu không hợp lệ.'), { code: 'API_ERROR', httpStatus: response.status });
    return data;
  } catch (error) {
    // Keep the actual deployment failure visible in runtime logs; never log
    // response bodies, credentials, or the user's search keyword.
    console.error('[NguonC]', JSON.stringify({ host: target.hostname, operation: path.startsWith('film/') ? 'detail' : 'search', code: nguoncErrorCode(error), details: nguoncErrorDetails(error) }));
    throw error;
  }
}
