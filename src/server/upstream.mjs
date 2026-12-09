export function apiTarget(input, base = 'https://phimapi.com') {
  if (!input.pathname.startsWith('/api/')) return null;
  const path = input.pathname.slice(4);
  const anime = path === '/anime';
  const blockbuster = path === '/bom-tan-au-my';
  const curated = anime || blockbuster;
  const latest = path === '/danh-sach/phim-moi-cap-nhat';
  const taxonomy = /^\/(the-loai|quoc-gia)$/.test(path);
  const detail = /^\/phim\/[a-z0-9-]+$/.test(path);
  const list = /^\/v1\/api\/(danh-sach\/(phim-bo|phim-le|hoat-hinh|tv-shows|phim-chieu-rap)|(?:the-loai|quoc-gia)\/[a-z0-9-]+|tim-kiem)$/.test(path);
  if (!curated && !latest && !taxonomy && !detail && !list) return null;
  const url = new URL(base.replace(/\/$/, '') + (anime ? '/v1/api/danh-sach/hoat-hinh' : blockbuster ? '/v1/api/the-loai/hanh-dong' : path));
  if (!['https:', 'http:'].includes(url.protocol)) throw Error('Invalid API protocol');
  if (latest || list || curated) {
    const page = Math.min(10000, Math.max(1, parseInt(input.searchParams.get('page') || '1', 10) || 1));
    url.searchParams.set('page', String(page));
  }
  if (list || curated) {
    if (input.searchParams.has('limit') || curated) {
      const limit = Math.min(curated ? 20 : 64, Math.max(1, parseInt(input.searchParams.get('limit'), 10) || (curated ? 20 : 24)));
      url.searchParams.set('limit', String(limit));
    }
    const patterns = {
      category: /^[a-z0-9-]+$/, country: /^[a-z0-9-]+$/, year: /^\d{4}(,\d{4})?$/,
      sort_field: /^(modified\.time|_id|year)$/, sort_type: /^(asc|desc)$/,
      sort_lang: /^(vietsub|thuyet-minh|long-tieng)$/,
    };
    for (const [key, pattern] of Object.entries(patterns)) {
      const value = input.searchParams.get(key);
      if (value && pattern.test(value)) url.searchParams.set(key, value);
    }
  }
  if (curated) {
    // Curated endpoints keep their country and genre fixed, independent of caller filters.
    url.searchParams.set('country', anime ? 'nhat-ban' : 'au-my');
    if (blockbuster) url.searchParams.set('category', 'hanh-dong');
    if (!url.searchParams.has('sort_field')) url.searchParams.set('sort_field', 'modified.time');
    if (!url.searchParams.has('sort_type')) url.searchParams.set('sort_type', 'desc');
  }
  if (path === '/v1/api/tim-kiem') url.searchParams.set('keyword', (input.searchParams.get('keyword') || '').slice(0, 150));
  return url;
}
export async function proxyRequest(request, base) {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  const target = apiTarget(new URL(request.url), base);
  if (!target) return Response.json({ message: 'Đường dẫn không hợp lệ.' }, { status: 404 });
  try {
    const response = await fetch(target, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    if (response.status === 404) return Response.json({ message: 'Không tìm thấy dữ liệu phim.' }, { status: 404 });
    if (!response.ok) throw Error('upstream ' + response.status);
    const data = await response.json();
    if (!data || typeof data !== 'object' || data.status === false || data.status === 'error') throw Error('Invalid upstream response');
    return Response.json(data, { headers: { 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return Response.json({ message: 'Nguồn phim hiện chưa phản hồi. Vui lòng thử lại sau.' }, { status: 502 });
  }
}
