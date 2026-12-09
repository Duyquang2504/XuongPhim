import { getMovies } from '@/services/movie-api';
import { MovieShelf } from './movie-shelf';

export async function BlockbusterRow() {
  const data = await getMovies('/bom-tan-au-my?page=1&limit=20').catch(() => null);
  return <MovieShelf title="Bom tấn Âu Mỹ" href="/danh-sach/bom-tan-au-my" movies={data?.items || []} variant="cinema"
    emptyMessage={data ? 'Chưa có phim hành động Âu Mỹ trong danh sách.' : 'Chưa tải được phim hành động Âu Mỹ. Vui lòng thử lại sau.'} />;
}
