const marker = /\s*(?:\(|\[)?\s*(?:phần|phan|season|mùa|mua)\s*(\d{1,3})\s*[)\]]?\s*$/iu;
const clean = value => String(value || '').replace(marker, '').replace(/[\s:–—-]+$/u, '').trim();
const key = value => value.normalize('NFKC').toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim();

export function seriesIdentity(movie) {
  const titleMatch = movie.title.match(marker);
  const originalMatch = movie.originalTitle.match(marker);
  const season = movie.seasonNumber ?? (titleMatch ? Number(titleMatch[1]) : originalMatch ? Number(originalMatch[1]) : undefined);
  if (season === undefined) return null;
  const title = clean(movie.title);
  if (!title) return null;
  return { title, originalTitle: clean(movie.originalTitle), season,
    key: movie.tmdbType === 'tv' && movie.tmdbId ? `tv:${movie.tmdbId}` : `title:${key(title)}` };
}

export function sameSeries(first, second) {
  const a = seriesIdentity(first), b = seriesIdentity(second);
  if (!a || !b) return false;
  if (first.tmdbType === 'tv' && second.tmdbType === 'tv' && first.tmdbId && second.tmdbId) return first.tmdbId === second.tmdbId;
  return key(a.title) === key(b.title) && (!a.originalTitle || !b.originalTitle || key(a.originalTitle) === key(b.originalTitle));
}

export function sortSeriesParts(movies) {
  return [...new Map(movies.map(movie => [movie.slug, movie])).values()].sort((a, b) => {
    const first = seriesIdentity(a)?.season ?? Number.MAX_SAFE_INTEGER;
    const second = seriesIdentity(b)?.season ?? Number.MAX_SAFE_INTEGER;
    return first - second || a.title.localeCompare(b.title, 'vi', { numeric: true });
  });
}

export function groupMovieSeries(movies) {
  const groups = [];
  const seen = new Set();
  for (const movie of movies) {
    if (seen.has(movie.slug)) continue;
    seen.add(movie.slug);
    if (movie.series) { groups.push({ standalone: movie }); continue; }
    const identity = seriesIdentity(movie);
    if (!identity) { groups.push({ standalone: movie }); continue; }
    const existing = groups.find(group => group.parts && group.parts.every(part => sameSeries(part, movie)));
    if (existing) existing.parts.push(movie);
    else groups.push({ parts: [movie] });
  }
  return groups.map(group => {
    if (group.standalone) return group.standalone;
    const parts = sortSeriesParts(group.parts);
    const identity = seriesIdentity(parts[0]);
    return { ...parts[0], series: { title: identity.title, originalTitle: identity.originalTitle,
      parts: parts.map(part => ({ slug: part.slug, title: part.title, season: seriesIdentity(part).season, year: part.year, currentEpisode: part.currentEpisode })) } };
  });
}

export function totalEpisodeCount(movie) {
  const total = String(movie.totalEpisodes || '').trim().match(/^(\d+)(?:\s*(?:tập|episodes?|eps?))?$/iu)?.[1];
  if (total && Number(total) > 0) return Number(total);
  const pair = movie.currentEpisode.match(/\d+\s*\/\s*(\d+)/)?.[1];
  if (pair && Number(pair) > 0) return Number(pair);
  if (movie.type === 'single' || /\bfull\b/i.test(movie.currentEpisode)) return 1;
  return null;
}

export function seasonOptionLabel(movie) {
  const total = totalEpisodeCount(movie);
  return [movie.title, movie.year || 'Chưa rõ năm', total ? `${total} tập` : 'Đang cập nhật số tập'].join(' · ');
}
