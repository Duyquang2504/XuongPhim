const key = value => (value || '').normalize('NFKC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const folded = value => key(value).normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
function titlePart(movie) {
  const title = folded(movie.title);
  const match = title.match(/\s+(?:(?:phan|season|mua)\s*)?(\d{1,3})$/);
  return { base: match ? title.slice(0, match.index) : title, season: match ? Number(match[1]) : undefined };
}
export function sameSearchMovie(a, b) {
  const first = titlePart(a), second = titlePart(b);
  if (first.season !== undefined && second.season !== undefined && first.season !== second.season) return false;
  // Some providers attach incorrect/default TMDB IDs and season 1 to sequels.
  // Release years can differ by one year between regional and original release.
  // Accept that only with matching names, original titles and explicit parts.
  const matchingYear = a.year && b.year && (a.year === b.year ||
    (first.season !== undefined && second.season !== undefined && Math.abs(Number(a.year) - Number(b.year)) === 1));
  if (matchingYear && key(a.originalTitle) && key(a.originalTitle) === key(b.originalTitle) &&
    first.base === second.base && first.season === second.season) return true;
  // A TV series ID covers multiple seasons; never merge known distinct parts.
  if (a.seasonNumber !== undefined && b.seasonNumber !== undefined && a.seasonNumber !== b.seasonNumber) return false;
  const part = movie => movie.seasonNumber ?? (movie.title.match(/(?:phần|season)\s*(\d+)/iu)?.[1] ? Number(movie.title.match(/(?:phần|season)\s*(\d+)/iu)[1]) : undefined);
  if (part(a) !== undefined && part(b) !== undefined && part(a) !== part(b)) return false;
  if (a.year && b.year && a.year !== b.year) return false;
  if (a.tmdbId && b.tmdbId) return a.tmdbId === b.tmdbId && (!a.tmdbType || !b.tmdbType || a.tmdbType === b.tmdbType);
  if (a.slug === b.slug) return true;
  // Require year for title matching to avoid merging remakes with missing IDs.
  return Boolean(a.year && b.year && ((key(a.originalTitle) && key(a.originalTitle) === key(b.originalTitle)) || (key(a.title) && key(a.title) === key(b.title))));
}
export function mergeSearchMovies(primary, secondary) {
  const items = [];
  const uniqueSecondary = secondary.filter(movie => !primary.some(existing => sameSearchMovie(existing, movie)));
  for (let index = 0; index < Math.max(primary.length, uniqueSecondary.length); index++) {
    for (const movie of [primary[index], uniqueSecondary[index]]) {
      if (movie && !items.some(existing => sameSearchMovie(existing, movie))) items.push(movie);
    }
  }
  return items;
}

export function rankSearchMovies(items, keyword) {
  const query = folded(keyword).replace(/\b(?:phan|season|mua)\s+(?=\d)/g, '');
  const words = query.split(' ').filter(Boolean);
  const score = movie => Math.max(...[movie.title, movie.originalTitle, movie.slug.replaceAll('-', ' ')].map(value => {
    const title = folded(value).replace(/\b(?:phan|season|mua)\s+(?=\d)/g, '');
    if (!title || !query) return 0;
    if (title === query) return 1000;
    if (title.startsWith(query + ' ')) return 800;
    if (title.includes(query)) return 600;
    const tokens = title.split(' ');
    const matches = words.filter(word => tokens.includes(word)).length;
    return matches === words.length ? 400 : matches * 20;
  }));
  return items.map((movie, index) => ({ movie, index, score: score(movie) }))
    .sort((a, b) => b.score - a.score || a.index - b.index).map(item => item.movie);
}

// Each UI page combines the corresponding upstream pages. Compare earlier pages
// too so a film returned on page 1 by one provider cannot reappear on page 2.
export async function combinedSearch(loaders, page = 1) {
  const results = await Promise.allSettled(loaders.map(load => load(page)));
  const failed = results.filter(result => result.status === 'rejected').length;
  if (failed === loaders.length) throw new Error('Không tải được kết quả tìm kiếm. Vui lòng thử lại.');
  const current = results.map(result => result.status === 'fulfilled' ? result.value : { items: [], totalPages: 0 });
  const prior = [[], []];
  if (page > 1) {
    // Fetch in small batches to avoid a burst of upstream requests on page jumps.
    for (let start = 1; start < page; start += 5) {
      const jobs = [];
      for (let p = start; p < Math.min(page, start + 5); p++) {
        loaders.forEach((load, index) => {
          if (p <= (current[index].totalPages ?? page)) jobs.push(load(p).then(data => ({ index, items: data.items })));
        });
      }
      const previous = await Promise.allSettled(jobs);
      for (const result of previous) if (result.status === 'fulfilled') prior[result.value.index].push(...result.value.items);
    }
  }
  return {
    items: mergeSearchMovies(
      current[0].items.filter(movie => !prior[1].some(previous => sameSearchMovie(previous, movie))),
      current[1].items.filter(movie => !prior[0].some(previous => sameSearchMovie(previous, movie))),
    ),
    totalPages: current.some(data => data.totalPages === null) ? null : Math.max(1, ...current.map(data => data.totalPages)),
    partial: failed > 0,
  };
}
