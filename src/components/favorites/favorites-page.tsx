"use client";
import { useFavorites } from './favorites-provider';
import { MovieGrid } from '@/components/movies/movie-grid';
import { Notice } from '@/components/ui/notice';
export function FavoritesPage() {
  const { movies, ready } = useFavorites();
  return (
    <>
      <div className="eyebrow">Bộ sưu tập cá nhân</div>
      <h1 className="page-title">Phim yêu thích</h1>
      {!ready ? <p role="status">Đang đọc phim đã lưu…</p> : (
        <>
          <p className="muted">{movies.length} bộ phim đã lưu · Chỉ trên trình duyệt này</p>
          {movies.length ? <MovieGrid movies={movies} /> : (
            <Notice title="Bộ sưu tập đang chờ bạn">
              <p>Nhấn biểu tượng trái tim trên một bộ phim để lưu vào đây.</p>
            </Notice>
          )}
        </>
      )}
    </>
  );
}
