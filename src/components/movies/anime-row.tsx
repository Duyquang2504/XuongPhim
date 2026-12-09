import { getMovies } from '@/services/movie-api';
import { MovieShelf } from './movie-shelf';

export async function AnimeRow() {
  const data = await getMovies('/anime?page=1&limit=20').catch(() => null);
  return <MovieShelf title="Anime cuồng nhiệt" href="/danh-sach/anime" movies={data?.items || []} variant="anime"
    emptyMessage={data ? 'Chưa có anime Nhật Bản trong danh sách.' : 'Chưa tải được danh sách anime. Vui lòng thử lại sau.'} />;
}
