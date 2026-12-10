const marker = /\s*(?:\(|\[)?\s*(?:phần|phan|season|mùa|mua)\s*(\d{1,3})\s*[)\]]?\s*$/iu;
const clean = value => String(value || '').replace(marker, '').replace(/[\s:–—-]+$/u, '').trim();
const key = value => value.normalize('NFKC').toLocaleLowerCase('vi').replace(/\s+/g, ' ').trim();

export function seriesIdentity(movie) {
  const titleMatch = movie.title.match(marker);
  const originalMatch = movie.originalTitle.match(marker);
  const slugMatch = movie.slug.match(/-(?:phan|season|mua)-(\d{1,3})$/i);
  // Names are stronger than upstream metadata, which often defaults to season 1.
  const television = movie.tmdbType === 'tv' || movie.type === 'series';
  const numberedTitle = television && movie.title.match(/^(.+\D)\s+(\d{1,3})$/u);
  const season = titleMatch ? Number(titleMatch[1]) : originalMatch ? Number(originalMatch[1]) :
    slugMatch ? Number(slugMatch[1]) : numberedTitle ? Number(numberedTitle[2]) : movie.seasonNumber;
  if (season === undefined) return null;
  const title = numberedTitle && !titleMatch ? clean(numberedTitle[1]) : clean(movie.title);
  if (!title) return null;
  return { title, originalTitle: clean(movie.originalTitle), season,
    key: movie.tmdbType === 'tv' && movie.tmdbId ? `tv:${movie.tmdbId}` : `title:${key(title)}` };
}

export function sameSeries(first, second) {
  const a = seriesIdentity(first), b = seriesIdentity(second);
  if (!a || !b) return false;
  const originalRoot = value => key(value.split(/[:：]/u)[0]);
  const titlesMatch = key(a.title) === key(b.title) && (!a.originalTitle || !b.originalTitle || originalRoot(a.originalTitle) === originalRoot(b.originalTitle));
  if (first.tmdbType === 'tv' && second.tmdbType === 'tv' && first.tmdbId && second.tmdbId) {
    if (first.tmdbId === second.tmdbId) return true;
    const unreliableSeason = (first.seasonNumber !== undefined && first.seasonNumber !== a.season) ||
      (second.seasonNumber !== undefined && second.seasonNumber !== b.season);
    return unreliableSeason && titlesMatch;
  }
  return titlesMatch;
}

export function sortSeriesParts(movies) {
  const unique = [];
  for (const movie of movies) {
    if (!unique.some(part => part.slug === movie.slug || (sameSeries(part, movie) && seriesIdentity(part)?.season === seriesIdentity(movie)?.season))) unique.push(movie);
  }
  return unique.sort((a, b) => {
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
