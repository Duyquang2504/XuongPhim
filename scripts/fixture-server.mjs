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
      response.end('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#5c263a"/><stop offset="1" stop-color="#171b2d"/></linearGradient></defs><path fill="url(#g)" d="M0 0h400v600H0z"/><text x="200" y="300" text-anchor="middle" fill="white" font-size="32">XƯỞNGPHIM</text></svg>');
      return;
    }
    if (url.pathname === '/backdrop.svg') {
      response.writeHead(200, { 'Content-Type': 'image/svg+xml' });
      response.end('<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720"><defs><linearGradient id="g"><stop stop-color="#16243a"/><stop offset="1" stop-color="#82512b"/></linearGradient></defs><path fill="url(#g)" d="M0 0h1280v720H0z"/><circle cx="900" cy="290" r="150" fill="#ffb86c" opacity=".35"/></svg>');
      return;
    }
    if (url.pathname.startsWith('/player/')) {
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end('<!doctype html><html lang="vi"><title>Demo player</title><body style="background:#111;color:white;font:24px system-ui;text-align:center"><p>Trình phát demo</p><p>Đây là dữ liệu mẫu để kiểm tra giao diện và chuyển tập.</p></body></html>');
      return;
    }
    const movie = (slug = 'dem-dien-anh', name = 'Đêm điện ảnh') => ({
      slug, name, origin_name: 'A Night at the Movies',
      thumb_url: `${origin}/backdrop.svg`, poster_url: `${origin}/poster.svg`,
      quality: 'HD', lang: 'Vietsub', episode_current: 'Hoàn tất (2/2)',
      year: 2026, tmdb: { id: String([...slug].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0)), vote_average: 8.2 },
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
    const seriesPart = number => ({ ...movie(`vu-tru-thu-nghiem-phan-${number}`, `Vũ Trụ Thử Nghiệm (Phần ${number})`),
      origin_name: `Demo Universe (Season ${number})`, tmdb: { id: '2290', type: 'tv', season: number }, year: 2000 + number });
    const numberedPart = number => ({ ...movie(`numbered-series-${number}`, `Dòng Thời Gian ${number}`),
      origin_name: `Timeline: Chapter ${number}`, tmdb: { id: '76321', type: 'tv', season: 1 }, type: 'series', year: 2000 + number });
    const aliasedPart = secondary => ({ ...movie(secondary ? 'alias-series-phan-2' : 'alias-series-2', secondary ? 'Hành Trình (Phần 2)' : 'Hành Trình 2'),
      origin_name: 'Alias Journey: Prelude', year: secondary ? 2016 : 2017, tmdb: {}, type: 'series' });
    const feature = { ...movie('feature-demo', 'Chuyến Tàu Qua Những Vì Sao'), origin_name: 'A Train Across the Stars', type: 'single', episode_current: 'Full', episode_total: '1', time: '112 phút', tmdb: { id: '900001', type: 'movie' } };
    const exclusive = { ...movie('chi-co-nguonc', 'Chỉ có NguồnC'), original_name: 'NguonC Exclusive', origin_name: undefined };
    if (url.pathname === '/api/films/search') {
      const keyword = url.searchParams.get('keyword');
      if (keyword === 'Alias Journey: Prelude') {
        const items = [...Array.from({ length: 24 }, (_, index) => movie(`alias-noise-${index}`, `Other ${index}`)), aliasedPart(true)];
        const page = Number(url.searchParams.get('page') || 1);
        return json({ status: 'success', items: items.slice((page - 1) * 10, page * 10), paginate: { total_items: 25, items_per_page: 10, total_page: 3, current_page: page } });
      }
      if (keyword === 'federated-ranking') {
        const all = Array.from({ length: 25 }, (_, index) => movie(`nc-ranked-${index}`, index === 10 ? 'Federated Ranking' : `Other NC ${index}`));
        const page = Number(url.searchParams.get('page') || 1);
        return json({ status: 'success', items: all.slice((page - 1) * 10, page * 10), paginate: { current_page: page, total_page: 3, total_items: 25, items_per_page: 10 } });
      }
      if (keyword === 'both-down' || keyword === 'nc-down') return json({ status: 'error' }, 503);
      const items = keyword === 'hop-nhat' ? [movie(), exclusive] : keyword === 'chi-co-nguonc' || keyword === 'kk-down' ? [exclusive] : [];
      return json({ status: 'success', items, paginate: { current_page: 1, total_page: 1, total_items: items.length, items_per_page: 10 } });
    }
    if (url.pathname.startsWith('/api/film/')) {
      const slug = url.pathname.split('/').at(-1);
      if (slug === 'feature-demo' || slug === 'feature-nc-only') return json({ status: 'success', movie: { ...feature, slug, type: '', category: { 1: { group: { name: 'Định dạng' }, list: [{ name: 'Phim lẻ' }] } }, episodes: [{ server_name: 'Lồng tiếng', items: [{ name: '1', embed: `${origin}/player/nguonc/0` }] }] } });
      if (slug === 'numeric-episodes') return json({ status: 'success', movie: { ...movie(slug), type: 'series', episodes: [{ server_name: 'Vietsub', items: [{ name: '01', embed: `${origin}/player/nguonc/0` }, { name: '2', embed: `${origin}/player/nguonc/1` }] }] } });
      if (slug === 'alias-series-2') return json({ status: 'error' }, 404);
      if (slug === 'alias-series-phan-2') return json({ status: 'success', movie: { ...aliasedPart(true), episodes: [{ server_name: 'Lồng tiếng', items: [0, 1].map(index => ({ name: `Tập ${index + 1}`, embed: `${origin}/player/nguonc/${index}` })) }] } });
      if (slug === 'nguonc-missing') return json({ status: 'error' }, 404);
      if (slug === 'nguonc-unavailable') return json({ status: 'error' }, 503);
      const season = slug.match(/^vu-tru-thu-nghiem-phan-([1-5])$/)?.[1];
      return json({ status: 'success', movie: { ...(slug === 'chi-co-nguonc' ? exclusive : season ? seriesPart(Number(season)) : movie(slug)), episodes: [{ server_name: 'Vietsub #1', items: [0, 1].map(index => ({ name: `Tập ${index + 1}`, embed: `${origin}/player/nguonc/${index}` })) }] } });
    }
    if (url.pathname === '/the-loai') return json({ status: 'success', data: { items: [
      { slug: 'hanh-dong', name: 'Hành động' }, { slug: 'tinh-cam', name: 'Tình cảm' },
      { slug: 'hai-huoc', name: 'Hài hước' }, { slug: 'khoa-hoc', name: 'Khoa học' },
    ] } });
    if (url.pathname === '/quoc-gia') return json({ status: 'success', data: { items: [
      { slug: 'han-quoc', name: 'Hàn Quốc' }, { slug: 'viet-nam', name: 'Việt Nam' },
    ] } });
    if (url.pathname === '/phim/khong-ton-tai') return json({ status: false, msg: 'Not found' }, 404);
    if (url.pathname === '/phim/chi-co-nguonc') return json({ status: false }, 404);
    if (url.pathname.startsWith('/phim/')) {
      const slug = url.pathname.split('/').at(-1);
      if (slug === 'feature-nc-only') return json({ status: false }, 404);
      if (slug === 'feature-demo') return json({ status: true, movie: feature, episodes: [{ server_name: 'Vietsub', server_data: [{ name: 'Full', link_embed: `${origin}/player/0/0` }] }] });
      if (slug === 'alias-series-2') return json({ status: true, movie: aliasedPart(false), episodes });
      const numbered = slug.match(/^numbered-series-(2|3|7)$/)?.[1];
      if (numbered) return json({ status: true, movie: numberedPart(Number(numbered)), episodes });
      if (slug === 'long-description') return json({ status:true, movie:{ ...movie(slug), content:`<p>${'Một hành trình khám phá những bí mật của thành phố và những con người cùng nhau vượt qua thử thách. '.repeat(12)}</p>` }, episodes });
      const season = slug.match(/^vu-tru-thu-nghiem-phan-([1-5])$/)?.[1];
      if (season) return json({ status: true, movie: seriesPart(Number(season)), episodes });
      const titles = { 'hanh-trinh-moi': 'Hành trình mới', 'phia-sau-anh-den': 'Phía sau ánh đèn', 'ngay-tro-ve': 'Ngày trở về', 'chuyen-dem': 'Chuyện đêm' };
      return json({ status: true, movie: movie(slug, titles[slug]), episodes });
    }
    const latest = url.pathname === '/danh-sach/phim-moi-cap-nhat';
    if (latest || /^\/v1\/api\/(danh-sach|the-loai|quoc-gia|tim-kiem)(\/|$)/.test(url.pathname)) {
      const keyword = url.searchParams.get('keyword');
      if (keyword === 'Dòng Thời Gian') return json({ status: 'success', data: { items: [7, 3, 2].map(numberedPart), params: { pagination: { totalPages: 1 } } } });
      if (keyword === 'federated-ranking') return json({ status: 'success', data: {
        items: Array.from({ length: 24 }, (_, index) => movie(`kk-noise-${index}`, `Other KK ${index}`)),
        params: { pagination: { totalPages: 1, totalItems: 24, totalItemsPerPage: 24 } },
      } });
      if (keyword === 'kk-down' || keyword === 'both-down') return json({ status: false }, 503);
      if (keyword === 'chi-co-nguonc') return json({ status: 'success', data: { items: [], params: { pagination: { totalPages: 1 } } } });
      if (keyword === 'Vũ Trụ Thử Nghiệm') return json({ status: 'success', data: {
        items: [5, 4, 3, 2, 1].map(seriesPart),
        params: { pagination: { totalItems: 5, totalItemsPerPage: 64, totalPages: 1, currentPage: 1 } },
      } });
      if (keyword === 'loi-api') return json({ message: 'Fixture failure' }, 503);
      if (keyword === 'nhieu-trang') return json({ status:'success', data:{
        items:[movie('ten-phim-dai', 'Một hành trình rất dài qua những miền ký ức và những câu chuyện chưa được kể'), movie()],
        params:{ pagination:{ totalItems:100, totalItemsPerPage:2, currentPage:Number(url.searchParams.get('page') || 1), totalPages:50 } },
      } });
      const page = Number(url.searchParams.get('page') || 1);
      if (url.pathname === '/v1/api/the-loai/hanh-dong' && url.searchParams.get('country') === 'au-my') {
        return json({ status: 'success', data: {
          items: Array.from({ length: 20 }, (_, index) => ({ ...movie(`hanh-dong-au-my-${(page - 1) * 20 + index + 1}`, `Hành động Âu Mỹ ${index + 1}`), type: 'single', episode_current: 'Full', country: [{ name: 'Âu Mỹ', slug: 'au-my' }], category: [{ name: 'Hành động', slug: 'hanh-dong' }, { name: 'Phiêu lưu', slug: 'phieu-luu' }] })),
          params: { pagination: { totalItems: 40, totalItemsPerPage: 20, currentPage: page, totalPages: 2 } },
        } });
      }
      if (url.pathname === '/v1/api/danh-sach/hoat-hinh' && url.searchParams.get('country') === 'nhat-ban') {
        return json({ status: 'success', data: {
          items: Array.from({ length: 20 }, (_, index) => ({ ...movie(`anime-nhat-${(page - 1) * 20 + index + 1}`, `Anime Nhật ${index + 1}`), country: [{ name: 'Nhật Bản', slug: 'nhat-ban' }], category: [{ name: 'Hoạt hình', slug: 'hoat-hinh' }] })),
          params: { pagination: { totalItems: 40, totalItemsPerPage: 20, currentPage: page, totalPages: 2 } },
        } });
      }
      const items = keyword === 'rong' ? [] : [movie(), movie('chuyen-dem', page > 1 ? 'Chuyện đêm — trang 2' : 'Chuyện đêm')];
      const extras = Array.from({ length: 13 }, (_, index) => movie(`phim-moi-${index + 1}`, `Phim mới ${index + 1}`));
      if (latest) return json({ status: true, items: [...items, movie('hanh-trinh-moi', 'Hành trình mới'), movie('phia-sau-anh-den', 'Phía sau ánh đèn'), movie('ngay-tro-ve', 'Ngày trở về'), ...extras], pagination: { totalItems: 30, totalItemsPerPage: 15, currentPage: page, totalPages: 2 } });
      // Real v1 responses nest items and may omit totalPages.
      return json({ status: 'success', data: {
        items: (url.pathname.startsWith('/v1/api/danh-sach/') ? [...items, ...extras, movie('phim-moi-11', 'Phim mới 11'), movie('phim-moi-12', 'Phim mới 12'), movie('phim-moi-13', 'Phim mới 13')] : items).map(item => ({ ...item, poster_url: 'poster.svg', thumb_url: 'poster.svg' })),
        APP_DOMAIN_CDN_IMAGE: `${origin}/images/`,
        params: { pagination: { totalItems: items.length ? 4 : 0, totalItemsPerPage: 2, currentPage: page } },
      } });
    }
    json({ message: 'Not found' }, 404);
  });
}
