import type { Movie } from '@/types/movie';
import { MovieCard } from './movie-card';
export function MovieGrid({ movies }: { movies: Movie[] }) {
  return <div className="grid">{movies.map(movie => <MovieCard key={movie.slug} movie={movie} />)}</div>;
}
