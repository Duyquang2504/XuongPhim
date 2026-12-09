import { getMovies } from '@/services/movie-api';
import { MovieShelf } from './movie-shelf';
export async function CategoryRow({ slug, title }: { slug: string; title: string }) {
  const data = await getMovies(`/v1/api/danh-sach/${slug}?page=1&limit=15`).catch(() => null);
  return <MovieShelf title={title} href={`/danh-sach/${slug}`} movies={data?.items || []} emptyMessage={data ? 'Chưa có phim trong danh mục này.' : 'Chưa tải được danh mục này.'} />;
}
