import type { Movie } from '@/types/movie';
import { MovieCard } from './movie-card';
import { groupMovieSeries } from '@/lib/movie-series.mjs';
export function MovieGrid({ movies }: { movies: Movie[] }) {
  return <div className="grid">{groupMovieSeries(movies).map(movie => <MovieCard key={movie.slug} movie={movie} />)}</div>;
}
