import Link from 'next/link';
import { pageMovie } from '@/server/page-movie';
import { MovieImage } from '@/components/movies/movie-image';
import { FavoriteButton } from '@/components/favorites/favorite-button';
import { EpisodeList } from '@/components/player/episode-list';
import { selectedIndex } from '@/lib/movie-data.mjs';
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
  return (
    <>
      <div className="breadcrumb"><Link href="/">Trang chủ</Link> / Chi tiết phim</div>
      <section className="detail">
        <div><MovieImage src={movie.posterUrl} alt={movie.title} className="detail-cover" priority /></div>
        <div>
          <div className="eyebrow">Thông tin phim</div>
          <h1>{movie.title}</h1>
          <div className="muted">{movie.originalTitle}</div>
          <div className="facts">{[movie.quality, movie.language, movie.duration, movie.currentEpisode].filter(Boolean).map((v, i) => <span key={i} className="chip">{v}</span>)}</div>
          <div className="actions">
            <Link className="btn primary" href={`/xem/${movie.slug}/0?server=${server}`}>▶ Xem phim</Link>
            <FavoriteButton movie={movie} />
          </div>
          <div className="description">
            <h2>Nội dung phim</h2>
            <p>{movie.description || 'Chưa có mô tả cho phim này.'}</p>
            <div className="facts">{movie.categories.map((v, i) => <span key={i} className="chip">{v}</span>)}</div>
            {movie.director && <p>Đạo diễn: {movie.director}</p>}
            {movie.cast && <p>Diễn viên: {movie.cast}</p>}
          </div>
        </div>
      </section>
      <EpisodeList movie={movie} server={server} />
    </>
  );
}
