import 'server-only';
import { cache } from 'react';
import { getMovie } from '@/services/movie-api';
import { searchMovies } from '@/services/movie-search';
import { sameSeries, seriesIdentity, sortSeriesParts } from '@/lib/movie-series.mjs';

export const getMovieSeries = cache(async (slug: string) => {
  const movie = await getMovie(slug);
  const identity = seriesIdentity(movie);
  if (!identity) return { movie, title: movie.title, originalTitle: movie.originalTitle, parts: [movie], unavailable: false, more: false };
  try {
    const result = await searchMovies(identity.title);
    const parts = sortSeriesParts([movie, ...result.items.filter(part => sameSeries(movie, part))]);
    return { movie, title: identity.title, originalTitle: identity.originalTitle, parts, unavailable: false, more: (result.totalPages || 1) > 1 };
  } catch {
    return { movie, title: identity.title, originalTitle: identity.originalTitle, parts: [movie], unavailable: true, more: false };
  }
});
