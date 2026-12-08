import Link from 'next/link';
import type { Movie } from '@/types/movie';
import { MovieImage } from './movie-image';
import { FavoriteButton } from '@/components/favorites/favorite-button';
export function MovieCard({ movie }: { movie: Movie }) {
  const href = '/phim/' + encodeURIComponent(movie.slug);
  return (
    <article className="card">
      <Link className="poster" href={href}>
        <MovieImage src={movie.posterUrl} alt={movie.title} />
        <span className="quality">{movie.quality || movie.language || 'Phim'}</span>
        <span className="episode">{movie.currentEpisode || 'Xem chi tiết'}</span>
      </Link>
      <h3><Link href={href} title={movie.title}>{movie.title}</Link></h3>
      <div className="card-foot">
        <p>{movie.originalTitle}</p>
        <FavoriteButton movie={movie} compact />
      </div>
    </article>
  );
}
