import Link from 'next/link';
import type { Movie } from '@/types/movie';
import { MovieImage } from './movie-image';
import { PosterPlay } from './poster-play';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { episodeStatus } from '@/lib/movie-data.mjs';
import { cinemaTicketPath } from '@/lib/card-shapes';
export function MovieCard({ movie, variant = 'default' }: { movie: Movie; variant?: 'default' | 'anime' | 'cinema' }) {
  const href = '/phim/' + encodeURIComponent(movie.slug);
  const title = movie.series?.title || movie.title;
  const originalTitle = movie.series?.originalTitle || movie.originalTitle;
  const { label: episode, ongoing } = episodeStatus(movie);
  const displayEpisode = episode.replaceAll('/', ' / ');
  const badge = <>{displayEpisode}{ongoing && <svg className="anime-ongoing-clock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Đang tiến hành"><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></svg>}</>;
  const badgeTitle = ongoing ? `${displayEpisode} Đang tiến hành`.trim() : displayEpisode;
  return (
    <article className={`card${variant === 'anime' ? ' anime-card' : variant === 'cinema' ? ' cinema-card' : ''}`}>
      <Link className="poster" href={href}>
        <MovieImage src={variant === 'cinema' ? movie.backdropUrl || movie.posterUrl : movie.posterUrl} alt={title} />
        <PosterPlay />
        {variant === 'cinema' && <svg className="cinema-poster-outline" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={cinemaTicketPath} vectorEffect="non-scaling-stroke" /></svg>}
        {variant === 'anime' && <svg className="anime-poster-outline" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
          <path className="anime-outline-left" d="M .05 .005 Q 0 0 0 .04 V .96 Q 0 1 .05 1 H .95 Q 1 1 1 .96 V .13 Q 1 .094 .95 .09 Z" vectorEffect="non-scaling-stroke" />
          <path className="anime-outline-right" d="M .05 .09 Q 0 .094 0 .13 V .96 Q 0 1 .05 1 H .95 Q 1 1 1 .96 V .04 Q 1 0 .95 .005 Z" vectorEffect="non-scaling-stroke" />
        </svg>}
        {variant === 'default' && <>
          <span className="quality">{movie.quality || movie.language || 'Phim'}</span>
          <span className="episode card-episode-status" title={badgeTitle}>{badge}</span>
        </>}
      </Link>
      {variant !== 'default' && <div className="anime-card-badges">
        <span className="anime-card-quality">{movie.quality || movie.language || 'Phim'}</span>
        <span className="anime-card-episode" title={badgeTitle}>{badge}</span>
      </div>}
      <h3><Link href={href} title={title}>{title}</Link></h3>
      <div className="card-foot">
        <p>{originalTitle}</p>
        <FavoriteButton movie={movie} compact />
      </div>
      {variant !== 'default' && movie.categories.length > 0 && <div className="anime-card-genres" aria-label="Thể loại">
        {movie.categories.slice(0, 3).map(category => <span key={category} title={category}>{category}</span>)}
      </div>}
    </article>
  );
}
