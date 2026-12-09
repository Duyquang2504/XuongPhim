const object = value => value && typeof value === 'object' && !Array.isArray(value) ? value : {};
const text = value => typeof value === 'string' || typeof value === 'number' ? String(value) : '';
const names = value => Array.isArray(value) ? value.map(text).filter(Boolean).join(', ') : text(value);
export function safeUrl(value) {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}
export function plainText(value) {
  return text(value).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ')
    .replace(/&lt;/gi, '<').replace(/&gt;/gi, '>').replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/&amp;/gi, '&').replace(/\s+/g, ' ').trim();
}
export function imageUrl(value, imageBase = 'https://phimimg.com/upload/vod/') {
  const source = text(value).trim();
  if (!source) return '';
  if (/^[a-z][a-z\d+.-]*:/i.test(source)) return safeUrl(source);
  try {
    const base = new URL(safeUrl(imageBase) || 'https://phimimg.com/upload/vod/');
    if (/^(upload\/vod|uploads\/movies)\//.test(source)) return safeUrl(new URL('/' + source, base.origin).href);
    // KKPhim v1 may return a bare CDN domain alongside image filenames.
    if (base.pathname === '/') base.pathname = '/upload/vod/';
    if (!base.pathname.endsWith('/')) base.pathname += '/';
    return safeUrl(new URL(source, base).href);
  } catch { return ''; }
}
export function normalizeMovie(input, fallbackSlug = '', options = {}) {
  const m = object(input);
  const rawEpisodes = options.episodes ?? m.episodes;
  const categoryNames = Array.isArray(m.category)
    ? m.category.map(c => text(c?.name)).filter(Boolean)
    : Object.values(object(m.category)).flatMap(c => Array.isArray(c?.list) ? c.list.map(x => text(x?.name)) : []).filter(Boolean);
  return {
    slug: text(m.slug) || fallbackSlug,
    title: text(m.name) || text(m.title) || 'Chưa có tên phim',
    originalTitle: text(m.origin_name || m.original_name || m.originalTitle),
    posterUrl: imageUrl(m.poster_url || m.posterUrl || m.thumb_url, options.imageBase),
    backdropUrl: imageUrl(m.thumb_url || m.backdropUrl || m.poster_url || m.posterUrl, options.imageBase),
    quality: text(m.quality), language: text(m.lang || m.language),
    currentEpisode: text(m.episode_current || m.current_episode || m.currentEpisode),
    duration: text(m.time) || text(m.duration),
    description: plainText(m.description || m.content),
    director: names(m.director), cast: names(m.actor || m.casts || m.cast),
    categories: Array.isArray(m.categories) ? m.categories.map(text) : categoryNames,
    servers: Array.isArray(rawEpisodes) ? rawEpisodes.map((raw, i) => {
      const s = object(raw);
      const items = s.server_data;
      return { name: text(s.server_name || s.name) || `Server ${i + 1}`,
        episodes: Array.isArray(items) ? items.map((rawEpisode, j) => {
          const e = object(rawEpisode);
          return { name: text(e.name) || `Tập ${j + 1}`, embedUrl: safeUrl(e.link_embed), hlsUrl: safeUrl(e.link_m3u8) };
        }) : [] };
    }) : [],
  };
}
export function normalizeList(input) {
  const root = object(input), data = root.data ? object(root.data) : root;
  const p = object(object(data.params).pagination || data.pagination);
  const explicit = Number(p.totalPages);
  const computed = Number(p.totalItems) / Number(p.totalItemsPerPage);
  const total = explicit > 0 ? explicit : Number.isFinite(computed) && computed >= 0 ? Math.max(1, Math.ceil(computed)) : null;
  const imageBase = data.APP_DOMAIN_CDN_IMAGE || data.pathImage || root.pathImage || root.APP_DOMAIN_CDN_IMAGE;
  return {
    items: Array.isArray(data.items) ? data.items.map(m => normalizeMovie(m, '', { imageBase })).filter(m => /^[a-z0-9-]+$/.test(m.slug)) : [],
    totalPages: Number.isFinite(total) && total > 0 ? Math.floor(total) : null,
  };
}
export function normalizeDetail(input, fallbackSlug = '') {
  const root = object(input), data = root.data ? object(root.data) : root;
  const movie = data.movie || data.item;
  if (!movie || typeof movie !== 'object' || Array.isArray(movie)) return null;
  return normalizeMovie(movie, fallbackSlug, {
    episodes: data.episodes ?? movie.episodes,
    imageBase: data.APP_DOMAIN_CDN_IMAGE || data.pathImage || root.pathImage,
  });
}
export function normalizeTaxonomy(input) {
  const root = object(input);
  const items = Array.isArray(input) ? input : object(root.data).items || root.items;
  return Array.isArray(items) ? items.filter(item => item && /^[a-z0-9-]+$/.test(item.slug) && typeof item.name === 'string')
    .map(item => [item.slug, item.name]) : [];
}
export function pageNumber(value) {
  if (Array.isArray(value)) return 1;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? Math.min(n, 10000) : 1;
}
export function selectedIndex(value, length) {
  if (Array.isArray(value)) return 0;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 && n < length ? n : 0;
}
export function readFavorites(raw) {
  try {
    const values = JSON.parse(raw || '[]');
    if (!Array.isArray(values)) return [];
    const seen = new Set();
    return values.filter(v => v && typeof v.slug === 'string' && /^[a-z0-9-]+$/.test(v.slug))
      .map(v => normalizeMovie(v)).filter(v => !seen.has(v.slug) && seen.add(v.slug));
  } catch { return []; }
}
export function favoriteRecord(movie) {
  return { slug: movie.slug, name: movie.title, origin_name: movie.originalTitle,
    poster_url: movie.posterUrl, thumb_url: movie.backdropUrl,
    episode_current: movie.currentEpisode, quality: movie.quality };
}
