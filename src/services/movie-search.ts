import 'server-only';
import { cache } from 'react';
import { getMovies } from './movie-api';
import { searchNguonc } from './nguonc-api';
import { combinedSearch, rankSearchMovies } from '@/lib/search-results.mjs';

export const searchMovies = cache(async (keyword: string, page = 1) => {
  const result = await combinedSearch([
  p => getMovies(`/v1/api/tim-kiem?${new URLSearchParams({ keyword, page: String(p), limit: '24' })}`),
  p => searchNguonc(keyword, p),
  ], page);
  return { ...result, items: rankSearchMovies(result.items, keyword) };
});
