import Link from 'next/link';
import type { Movie } from '@/types/movie';
import { seriesIdentity, totalEpisodeCount } from '@/lib/movie-series.mjs';
import { getMovieSeries } from '@/server/movie-series';
import { getMovie } from '@/services/movie-api';
import { SeasonDropdown } from './season-dropdown';

export async function MovieSeasonPicker({ movie, watch = false }: { movie: Movie; watch?: boolean }) {
  if (!seriesIdentity(movie)) return null;
  const data = await getMovieSeries(movie.slug);
  const parts = await Promise.all(data.parts.map(part => totalEpisodeCount(part) && part.year ? part : getMovie(part.slug).catch(() => part)));
  return <div className="season-section">
    <SeasonDropdown currentSlug={movie.slug} watch={watch} parts={parts.map(part => ({ slug: part.slug, title: part.title, season: seriesIdentity(part)?.season, year: part.year, episodes: totalEpisodeCount(part) }))} />
    {data.unavailable && <p className="season-notice" role="status">Chưa tải được đầy đủ các phần. Bạn có thể xem phần hiện tại hoặc tải lại trang để thử lại.</p>}
    {data.more && <Link className="season-notice" href={`/tim-kiem?q=${encodeURIComponent(data.title)}`}>Tìm thêm các phần khác</Link>}
  </div>;
}
