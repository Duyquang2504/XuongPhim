import 'server-only';
import { cache } from 'react';
import { apiTarget } from '@/server/upstream.mjs';
import { normalizeList, normalizeDetail, normalizeTaxonomy } from '@/lib/movie-data.mjs';
import { catalogs, type CatalogKind } from '@/config/catalog';
import type { Movie, MovieList } from '@/types/movie';
import { getNguoncMovie } from './nguonc-api';
export class MovieNotFoundError extends Error {}
async function request(path: string): Promise<unknown> {
  const target = apiTarget(new URL('http://local/api' + path), process.env.MOVIE_API_BASE_URL);
  if (!target) throw new Error('Đường dẫn dữ liệu không hợp lệ.');
  const response = await fetch(target, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15000), next: { revalidate: 60 },
  });
  if (response.status === 404) throw new MovieNotFoundError('Không tìm thấy phim.');
  if (!response.ok) throw new Error('Nguồn phim hiện chưa phản hồi. Vui lòng thử lại sau.');
  const data: unknown = await response.json();
  if (!data || typeof data !== 'object') throw new Error('Nguồn phim trả về dữ liệu không hợp lệ.');
  const result = data as Record<string, unknown>;
  if (result.status === false || result.status === 'error') throw new Error('Không tải được dữ liệu phim.');
  return result;
}
export async function getMovies(path: string): Promise<MovieList> {
  return normalizeList(await request(path));
}
export const getMovie = cache(async (slug: string): Promise<Movie> => {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new MovieNotFoundError('Không tìm thấy phim.');
  try {
    const data = await request('/phim/' + slug);
    const movie = normalizeDetail(data, slug);
    if (!movie) throw new MovieNotFoundError('Không tìm thấy phim.');
    return movie;
  } catch (error) {
    const alternate = await getNguoncMovie(slug).catch(() => null);
    if (alternate) return alternate;
    throw error;
  }
});

export const getCatalogOptions = cache(async () => {
  const [genres, countries] = await Promise.all([
    request('/the-loai').then(normalizeTaxonomy).catch(() => []),
    request('/quoc-gia').then(normalizeTaxonomy).catch(() => []),
  ]);
  return {
    'danh-sach': catalogs['danh-sach'],
    'the-loai': genres.length ? genres : catalogs['the-loai'],
    'quoc-gia': countries.length ? countries : catalogs['quoc-gia'],
  };
});

export async function getCatalogTitle(kind: CatalogKind, slug: string) {
  const options = await getCatalogOptions();
  return options[kind].find(([key]) => key === slug)?.[1];
}
