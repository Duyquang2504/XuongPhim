import 'server-only';
import { cache } from 'react';
import { normalizeDetail, normalizeList } from '@/lib/movie-data.mjs';
import type { Movie } from '@/types/movie';
import { requestNguonc } from '@/server/nguonc-upstream.mjs';

async function request(path: string) {
  return requestNguonc(path, process.env.NGUONC_API_BASE_URL || undefined);
}
export const getNguoncMovie = cache(async (slug: string): Promise<Movie | null> => {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const data = await request(`film/${slug}`);
  const movie = data && normalizeDetail(data, slug);
  return movie ? { ...movie, source: 'nguonc' } : null;
});
const searchPage = cache(async (keyword: string, page: number) => request(`films/search?${new URLSearchParams({ keyword, page: String(page) })}`));

export const searchNguonc = cache(async (keyword: string, page: number) => {
  const first = await searchPage(keyword, 1);
  if (!first) return { items: [], totalPages: 1 };
  const size = Number(first.paginate?.items_per_page) || 10;
  const total = Number(first.paginate?.total_items);
  const pages = Number(first.paginate?.total_page) || 1;
  const count = Number.isFinite(total) && total >= 0 ? total : pages * size;
  const start = (page - 1) * 24;
  if (start >= count) return { items: [], totalPages: Math.max(1, Math.ceil(count / 24)) };
  const firstPage = Math.floor(start / size) + 1;
  const lastPage = Math.min(pages, Math.ceil(Math.min(start + 24, count) / size));
  const batches = await Promise.all(Array.from({ length: lastPage - firstPage + 1 }, (_, index) => searchPage(keyword, firstPage + index)));
  const items = batches.flatMap(data => normalizeList(data).items).slice(start % size, start % size + Math.min(24, count - start));
  return { items: items.map(movie => ({ ...movie, source: 'nguonc' as const })), totalPages: Math.max(1, Math.ceil(count / 24)) };
});
