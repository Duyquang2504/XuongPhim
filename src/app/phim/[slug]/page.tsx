import Link from 'next/link';
import { Suspense } from 'react';
import { pageMovie } from '@/server/page-movie';
import { MovieImage } from '@/components/movies/movie-image';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { EpisodeList } from '@/components/player/episode-list';
import { MovieSeasonPicker } from '@/components/player/movie-season-picker';
import { selectedIndex } from '@/lib/movie-data.mjs';
import { totalEpisodeCount } from '@/lib/movie-series.mjs';
import { DetailTabs } from '@/components/movies/detail-tabs';
import { MovieSynopsis } from '@/components/movies/movie-synopsis';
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
  const movie = await pageMovie((await params).slug);
  const server = selectedIndex((await searchParams).server, movie.servers.length);
  const total = totalEpisodeCount(movie);
  const status = movie.status === 'completed' ? 'Hoàn tất' : movie.status === 'ongoing' ? 'Đang phát hành' : movie.currentEpisode || 'Đang cập nhật';
  const facts = [
    ['Năm phát hành', movie.year], ['Quốc gia', movie.countries?.join(', ')],
    ['Đạo diễn', movie.director], ['Thời lượng', movie.duration], ['Ngôn ngữ', movie.language],
    ['Tổng số tập', total ? `${total} tập` : movie.totalEpisodes || 'Đang cập nhật'], ['Tình trạng', status],
  ].filter(([, value]) => value);
  return (
    <div className="movie-detail-page">
      <div className="detail-banner" aria-hidden="true"><MovieImage src={movie.backdropUrl || movie.posterUrl} alt="" className="detail-backdrop" priority /></div>
      <div className="movie-detail-container">
        <div className="breadcrumb detail-breadcrumb"><Link href="/">Trang chủ</Link><span aria-hidden="true">/</span><span>{movie.title}</span></div>
        <section className="detail-intro">
          <div className="detail-poster-column"><div className="detail-poster-wrap"><MovieImage src={movie.posterUrl} alt={movie.title} className="detail-poster" priority />{movie.quality && <span className="detail-poster-quality">{movie.quality}</span>}</div><span className="detail-release-status"><i aria-hidden="true" />{status}</span></div>
          <div className="detail-summary">
          <div className="eyebrow">XưởngPhim · Không gian điện ảnh</div>
          <h1>{movie.title}</h1>
          {movie.originalTitle && <p className="detail-original-title">{movie.originalTitle}</p>}
          <div className="detail-metadata">
            {movie.tmdbScore && <span className="detail-rating"><span>TMDB</span><strong>{movie.tmdbScore.toFixed(1)}</strong><small>/ 10</small></span>}
            {movie.quality && <span className="hero-quality">{movie.quality}</span>}
            {movie.year && <span className="detail-meta-chip">{movie.year}</span>}
            {movie.duration && <span className="detail-meta-chip">{movie.duration}</span>}
            {movie.language && <span className="detail-meta-chip">{movie.language}</span>}
          </div>
          {movie.categories.length > 0 && <div className="detail-genres">{movie.categories.map((category, index) => <span key={`${category}-${index}`}>{category}</span>)}</div>}
          <div className="detail-actions">
            <Link className="btn primary detail-watch" href={`/xem/${movie.slug}/0?server=${server}`}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.6c0-.8.9-1.3 1.6-.9l11 7.4a1 1 0 0 1 0 1.8l-11 7.4c-.7.4-1.6-.1-1.6-.9V4.6Z" /></svg>Xem phim</Link>
            <FavoriteButton movie={movie} />
            {movie.trailerUrl && <a className="detail-trailer" href={movie.trailerUrl} target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="4" /><path d="m10 9 5 3-5 3V9Z" /></svg>Xem trailer<span className="sr-only"> (mở tab mới)</span></a>}
          </div>
          </div>
        </section>
        <div className="detail-content-grid">
          <div className="detail-main-column">
            <MovieSynopsis text={movie.description} />
            <DetailTabs key={movie.slug} movie={movie} episodes={<>
              <div className="detail-panel-heading"><h2>Chọn tập, bắt đầu câu chuyện</h2><p>{movie.currentEpisode || 'Danh sách tập và server phát phim'}</p></div>
              <Suspense fallback={<p className="muted" role="status">Đang tải các phần phim…</p>}><MovieSeasonPicker movie={movie} /></Suspense>
              <EpisodeList movie={movie} server={server} />
            </>} />
          </div>
          <aside className="detail-facts-panel" aria-label="Thông tin phim"><span className="detail-facts-eyebrow">HỒ SƠ ĐIỆN ẢNH</span><h2>Thông tin phim</h2><dl>{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></aside>
        </div>
      </div>
    </div>
  );
}
