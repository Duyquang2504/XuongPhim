"use client";
import type { Movie } from '@/types/movie';
import { useFavorites } from './favorites-provider';
export function FavoriteButton({ movie, compact = false }: { movie: Movie; compact?: boolean }) {
  const { movies, ready, toggle } = useFavorites();
  const saved = movies.some(m => m.slug === movie.slug);
  return (
    <button
      type="button"
      className={`${compact ? 'save-mini' : 'btn'} ${saved ? 'saved' : ''}`}
      aria-label={`${saved ? 'Bỏ yêu thích' : 'Yêu thích'} ${movie.title}`}
      aria-pressed={saved}
      disabled={!ready}
      onClick={() => toggle(movie)}
    >
      {compact ? (saved ? '♥' : '♡') : (saved ? '♥ Đã yêu thích' : '♡ Yêu thích')}
    </button>
  );
}
