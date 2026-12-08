import Link from 'next/link';
import type { Movie } from '@/types/movie';
import { MovieImage } from './movie-image';
export function Hero({ movie }: { movie: Movie }) {
  const slug = encodeURIComponent(movie.slug);
  return (
    <section className="hero">
      <MovieImage className="hero-back" src={movie.backdropUrl} alt="" priority />
      <div className="hero-content">
        <div className="eyebrow">Đêm nay, xem gì?</div>
        <h1>{movie.title}</h1>
        <div className="hero-meta">
          <span>{movie.originalTitle}</span>
          <span className="badge">{movie.quality || 'Mới cập nhật'}</span>
          <span>{movie.currentEpisode}</span>
        </div>
        <p>Một câu chuyện mới đang chờ bạn. Khám phá thông tin và chọn tập phim để bắt đầu.</p>
        <div className="actions">
          <Link className="btn primary" href={`/xem/${slug}/0`}>▶ Xem ngay</Link>
          <Link className="btn" href={`/phim/${slug}`}>Chi tiết phim</Link>
        </div>
      </div>
    </section>
  );
}
