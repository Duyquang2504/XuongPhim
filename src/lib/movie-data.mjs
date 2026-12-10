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
export function formatEpisodeName(value, index = 0) {
  const name = plainText(value).trim();
  if (/^full$/i.test(name)) return 'Bản đầy đủ';
  const numbered = name.match(/^(?:(?:tập|tap|episode|ep\.?)\s*[-.:]?\s*)?(\d+(?:[.,]\d+)?)(\s*(?:[-–—].*|\(.*\)))?$/iu);
  if (numbered) return `Tập ${numbered[1].replace(/^0+(?=\d)/, '')}${numbered[2] || ''}`;
  return name || `Tập ${index + 1}`;
}

export function isFeatureMovie(movie) {
  if (movie.type === 'series' || movie.type === 'tvshows') return false;
  if (movie.type === 'single') return true;
  if (movie.tmdbType === 'tv') return false;
  if (movie.tmdbType === 'movie') return true;
  return /^full$/i.test(movie.currentEpisode.trim()) && Number(movie.totalEpisodes) === 1 &&
    movie.seasonNumber === undefined && movie.servers.every(server => server.episodes.length <= 1);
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
  const tmdb = object(m.tmdb);
  const score = Number(tmdb.vote_average ?? tmdb.voteAverage ?? m.tmdbScore);
  const season = tmdb.season ?? m.seasonNumber;
  const rawCast = m.actor || m.castMembers || m.casts || m.cast;
  const castMembers = (Array.isArray(rawCast) ? rawCast : typeof rawCast === 'string' ? rawCast.split(/[,;]/) : [])
    .map(actor => typeof actor === 'string' ? { name: actor.trim(), character: '', photoUrl: '' } : {
      name: text(actor?.name).trim(), character: text(actor?.character), photoUrl: safeUrl(actor?.photoUrl || actor?.profile_url || actor?.image),
    }).filter(actor => actor.name);
  const rawGallery = Array.isArray(m.images) ? m.images : Array.isArray(m.gallery) ? m.gallery : [];
  const categoryNames = Array.isArray(m.category)
    ? m.category.map(c => text(c?.name)).filter(Boolean)
    : Object.values(object(m.category)).flatMap(c => Array.isArray(c?.list) ? c.list.map(x => text(x?.name)) : []).filter(Boolean);
  const categoryYear = Object.values(object(m.category)).find(c => c?.group?.name === 'Năm')?.list?.[0]?.name;
  const formats = Object.values(object(m.category)).find(c => c?.group?.name === 'Định dạng')?.list || [];
  const formatTypes = { 'Phim lẻ': 'single', 'Phim bộ': 'series', 'TV Shows': 'tvshows', 'Hoạt hình': 'hoathinh' };
  const categoryType = formats.map(item => formatTypes[text(item?.name)]).find(Boolean);
  return {
    slug: text(m.slug) || fallbackSlug,
    title: text(m.name) || text(m.title) || 'Chưa có tên phim',
    originalTitle: text(m.origin_name || m.original_name || m.originalTitle),
    posterUrl: imageUrl(m.poster_url || m.posterUrl || m.thumb_url, options.imageBase),
    backdropUrl: imageUrl(m.thumb_url || m.backdropUrl || m.poster_url || m.posterUrl, options.imageBase),
    quality: text(m.quality), language: text(m.lang || m.language),
    year: /^\d{4}$/.test(text(m.year || categoryYear)) ? text(m.year || categoryYear) : '',
    tmdbScore: Number.isFinite(score) && score > 0 && score <= 10 ? score : undefined,
    tmdbId: /^\d+$/.test(text(tmdb.id || m.tmdbId)) ? text(tmdb.id || m.tmdbId) : '',
    tmdbType: ['tv', 'movie'].includes(tmdb.type || m.tmdbType) ? tmdb.type || m.tmdbType : undefined,
    seasonNumber: season !== null && season !== undefined && season !== '' && Number.isSafeInteger(Number(season)) && Number(season) >= 0 ? Number(season) : undefined,
    currentEpisode: text(m.episode_current || m.current_episode || m.currentEpisode),
    totalEpisodes: text(m.episode_total || m.total_episodes || m.totalEpisodes),
    type: text(m.type) || categoryType || '',
    duration: text(m.time) || text(m.duration),
    description: plainText(m.description || m.content),
    director: names(m.director), cast: castMembers.map(actor => actor.name).join(', '), castMembers,
    countries: Array.isArray(m.country || m.countries) ? (m.country || m.countries).map(country => typeof country === 'string' ? country : text(country?.name)).filter(Boolean) : [],
    trailerUrl: safeUrl(m.trailer_url || m.trailerUrl), status: text(m.status),
    gallery: rawGallery.map((entry, index) => ({ url: safeUrl(typeof entry === 'string' ? entry : entry?.url || entry?.src), label: text(entry?.label) || `Ảnh phim ${index + 1}` })).filter(entry => entry.url),
    categories: Array.isArray(m.categories) ? m.categories.map(text) : categoryNames,
    servers: Array.isArray(rawEpisodes) ? rawEpisodes.map((raw, i) => {
      const s = object(raw);
      const items = s.server_data || s.items;
      return { name: text(s.server_name || s.name) || `Server ${i + 1}`,
        episodes: Array.isArray(items) ? items.map((rawEpisode, j) => {
          const e = object(rawEpisode);
          return { name: formatEpisodeName(e.name, j), embedUrl: safeUrl(e.link_embed || e.embed), hlsUrl: safeUrl(e.link_m3u8 || e.m3u8) };
        }) : [] };
    }) : [],
  };
}
export function normalizeList(input) {
  const root = object(input), data = root.data ? object(root.data) : root;
  const p = object(object(data.params).pagination || data.pagination || data.paginate);
  const explicit = Number(p.totalPages || p.total_page);
  const computed = Number(p.totalItems ?? p.total_items) / Number(p.totalItemsPerPage ?? p.items_per_page);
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

export function episodeLabel(movie) {
  const current = text(movie.currentEpisode).trim();
  if (movie.type === 'single' || /\bfull\b/i.test(current)) return 'Full';
  const pair = current.match(/(\d+)\s*\/\s*(\d+|\?)/);
  if (pair) return `${pair[1]}/${pair[2] === '?' ? 'Đang tiến hành' : pair[2]}`;
  const total = text(movie.totalEpisodes).match(/^\s*(\d+)/)?.[1];
  const watched = current.match(/(?:tập|tap|ep(?:isode)?)\s*(\d+)/i)?.[1] || current.match(/^\s*(\d+)\s*$/)?.[1];
  if (watched) return `${watched}/${total || 'Đang tiến hành'}`;
  if (total && /hoàn tất|hoàn thành|completed/iu.test(current)) return `${total}/${total}`;
  return 'Đang tiến hành';
}

export function episodeStatus(movie) {
  const label = episodeLabel(movie);
  const ratio = label.match(/^(\d+)\/(\d+)$/);
  if (ratio && Number(ratio[2]) === 0) return { label: `${ratio[1]}/`, ongoing: true };
  return {
    label: label.replace('Đang tiến hành', ''),
    ongoing: label.includes('Đang tiến hành') || Boolean(ratio && Number(ratio[1]) < Number(ratio[2])),
  };
}
