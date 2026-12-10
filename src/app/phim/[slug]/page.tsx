import Link from 'next/link';
import { Suspense } from 'react';
import { pageMovie } from '@/server/page-movie';
import { MovieImage } from '@/components/movies/movie-image';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { EpisodeList } from '@/components/player/episode-list';
import { isFeatureMovie } from '@/lib/movie-data.mjs';
import { MovieSeasonPicker } from '@/components/player/movie-season-picker';
import { totalEpisodeCount } from '@/lib/movie-series.mjs';
import { DetailTabs } from '@/components/movies/detail-tabs';
import { MovieSynopsis } from '@/components/movies/movie-synopsis';
import { playbackSelection } from '@/lib/playback-source.mjs';
import { playbackMovie } from '@/server/playback-movie';
import type { SearchParams } from '@/types/movie';

type Props = { params: Promise<{ slug: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props) {
  const movie = await pageMovie((await params).slug);
  return {
    title: movie.title, description: movie.description.slice(0, 160),
    alternates: { canonical: `/phim/${movie.slug}` },
    openGraph: { title: movie.title, description: movie.description.slice(0, 160), images: movie.posterUrl ? [movie.posterUrl] : [] },
  };
}

export default async function Detail({ params, searchParams }: Props) {
  const selection = playbackSelection((await searchParams).server);
  const { movie, options, offset, index: server } = await playbackMovie(await pageMovie((await params).slug), selection.nguonc, selection.index);
  const total = totalEpisodeCount(movie);
  const status = movie.status === 'completed' ? 'Hoàn tất' : movie.status === 'ongoing' ? 'Đang phát hành' : movie.currentEpisode || 'Đang cập nhật';
  const typeNames: Record<string, string> = { series:'Phim bộ', single:'Phim lẻ', hoathinh:'Hoạt hình', tvshows:'TV Shows' };
  const movieType = typeNames[movie.type || ''] || (movie.tmdbType === 'tv' || (total ?? 0) > 1 ? 'Phim bộ' : movie.tmdbType === 'movie' ? 'Phim lẻ' : '');
  const quickFacts = [
    [['Trạng thái', status], ['Năm', movie.year], ['Thể loại', movie.categories.join(', ')]],
    [['Loại', movieType], ['Thời lượng', movie.duration], ['Quốc gia', movie.countries?.join(', ')]],
  ].map(group => group.filter(([, value]) => value));
  return (
    <div className="movie-detail-page">
      <div className="detail-banner" aria-hidden="true"><MovieImage src={movie.backdropUrl || movie.posterUrl} alt="" className="detail-backdrop" priority /></div>
      <div className="movie-detail-container">
        <div className="detail-layout">
          <section className="detail-heading">
          <h1>{movie.title}</h1>
          {movie.originalTitle && <p className="detail-original-title">{movie.originalTitle}</p>}
          <div className="detail-metadata">
            {movie.quality && <span className="detail-quality">{movie.quality}</span>}
            {movie.language && <span className="detail-meta-chip">{movie.language}</span>}
            <span className="detail-meta-chip">{status}</span>
            {movie.tmdbScore && <span className="detail-rating"><span>TMDB</span><strong>{movie.tmdbScore.toFixed(1)}</strong></span>}
          </div>
          <div className="detail-quick-facts" aria-label="Thông tin chính">
            {quickFacts.map((group, index) => <dl key={index}>{group.map(([label, value]) => <div key={label}><dt>{label}:</dt><dd>{value}</dd></div>)}</dl>)}
          </div>
          </section>
          <aside className="detail-sidebar" aria-label="Poster và nội dung phim">
            <div className="detail-poster-column"><div className="detail-poster-wrap"><MovieImage src={movie.posterUrl} alt={movie.title} className="detail-poster" priority /></div></div>
            <MovieSynopsis key={movie.slug} text={movie.description} />
          </aside>
          <section className="detail-summary" aria-label="Xem và lưu phim">
          <div className="detail-actions">
            <Link className="btn primary detail-watch" href={`/xem/${movie.slug}/0?server=${offset + server}`}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.6c0-.8.9-1.3 1.6-.9l11 7.4a1 1 0 0 1 0 1.8l-11 7.4c-.7.4-1.6-.1-1.6-.9V4.6Z" /></svg>Xem phim</Link>
            <FavoriteButton movie={movie} />
            {movie.trailerUrl && <a className="detail-trailer" href={movie.trailerUrl} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="4" /><path d="m10 9 5 3-5 3V9Z" /></svg>Xem trailer<span className="sr-only"> (mở tab mới)</span></a>}
          </div>
          </section>
          <div className="detail-tabs-column">
            <DetailTabs key={movie.slug} movie={movie} episodes={<>
              {!isFeatureMovie(movie) && <div className="detail-panel-heading"><h2>Chọn tập, bắt đầu câu chuyện</h2><p>{movie.currentEpisode || 'Danh sách tập và server phát phim'}</p></div>}
              <EpisodeList movie={movie} server={server} offset={offset} options={options} seasons={<Suspense fallback={<p className="muted" role="status">Đang tải các phần phim…</p>}><MovieSeasonPicker movie={movie} /></Suspense>} />
            </>} />
          </div>
        </div>
      </div>
    </div>
  );
}
