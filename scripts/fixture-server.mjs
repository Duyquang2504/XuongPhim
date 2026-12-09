import http from 'node:http';

// Deterministic local data for development and browser tests. Never used by default.
export function createFixtureServer() {
  return http.createServer((request, response) => {
    const origin = `http://${request.headers.host}`;
    const url = new URL(request.url, origin);
    const json = (data, status = 200) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(data));
    };
    if (url.pathname === '/poster.svg' || url.pathname === '/images/poster.svg') {
      response.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      response.end('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#5c263a"/><stop offset="1" stop-color="#171b2d"/></linearGradient></defs><path fill="url(#g)" d="M0 0h400v600H0z"/><text x="200" y="300" text-anchor="middle" fill="white" font-size="32">PHIM ĐÊM</text></svg>');
      return;
    }
    if (url.pathname.startsWith('/player/')) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end('<!doctype html><html lang="vi"><title>Demo player</title><body style="background:#111;color:white;font:24px system-ui;text-align:center"><p>Trình phát demo</p><p>Đây là dữ liệu mẫu để kiểm tra giao diện và chuyển tập.</p></body></html>');
      return;
    }
    const movie = (slug = 'dem-dien-anh', name = 'Đêm điện ảnh') => ({
      slug, name, origin_name: 'A Night at the Movies',
      thumb_url: `${origin}/poster.svg`, poster_url: `${origin}/poster.svg`,
      quality: 'HD', lang: 'Vietsub', episode_current: 'Hoàn tất (2/2)',
      time: '45 phút/tập', content: '<p>Một câu chuyện dành cho đêm nay.</p>',
      director: ['Đạo diễn mẫu'], actor: ['Diễn viên mẫu'],
      category: [{ name: 'Tình cảm', slug: 'tinh-cam' }],
    });
    const episodes = [0, 1].map(server => ({
      server_name: `Server ${server + 1}`,
      server_data: [0, 1].map(episode => ({
        name: `Tập ${episode + 1}`, slug: String(episode + 1),
        link_embed: `${origin}/player/${server}/${episode}`,
        link_m3u8: url.pathname === '/phim/progress-demo' ? `${origin}/test-stream.m3u8` : '',
      })),
    }));
    if (url.pathname === '/the-loai') return json({ status: 'success', data: { items: [
      { slug: 'hanh-dong', name: 'Hành động' }, { slug: 'tinh-cam', name: 'Tình cảm' },
      { slug: 'hai-huoc', name: 'Hài hước' }, { slug: 'khoa-hoc', name: 'Khoa học' },
    ] } });
    if (url.pathname === '/quoc-gia') return json({ status: 'success', data: { items: [
      { slug: 'han-quoc', name: 'Hàn Quốc' }, { slug: 'viet-nam', name: 'Việt Nam' },
    ] } });
    if (url.pathname === '/phim/khong-ton-tai') return json({ status: false, msg: 'Not found' }, 404);
    if (url.pathname.startsWith('/phim/')) return json({ status: true, movie: movie(url.pathname.split('/').at(-1)), episodes });
    const latest = url.pathname === '/danh-sach/phim-moi-cap-nhat';
    if (latest || /^\/v1\/api\/(danh-sach|the-loai|quoc-gia|tim-kiem)(\/|$)/.test(url.pathname)) {
      const keyword = url.searchParams.get('keyword');
      if (keyword === 'loi-api') return json({ message: 'Fixture failure' }, 503);
      const page = Number(url.searchParams.get('page') || 1);
      const items = keyword === 'rong' ? [] : [movie(), movie('chuyen-dem', page > 1 ? 'Chuyện đêm — trang 2' : 'Chuyện đêm')];
      if (latest) return json({ status: true, items, pagination: { totalItems: 4, totalItemsPerPage: 2, currentPage: page, totalPages: 2 } });
      // Real v1 responses nest items and may omit totalPages.
      return json({ status: 'success', data: {
        items: items.map(item => ({ ...item, poster_url: 'poster.svg', thumb_url: 'poster.svg' })),
        APP_DOMAIN_CDN_IMAGE: `${origin}/images/`,
        params: { pagination: { totalItems: items.length ? 4 : 0, totalItemsPerPage: 2, currentPage: page } },
      } });
    }
    json({ message: 'Not found' }, 404);
  });
}
