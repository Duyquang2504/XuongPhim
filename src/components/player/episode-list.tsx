import Link from 'next/link';
import type { Movie } from '@/types/movie';
export function EpisodeList({ movie, server, episode, watch = false }: { movie: Movie; server: number; episode?: number; watch?: boolean }) {
  const slug = encodeURIComponent(movie.slug);
  if (!movie.servers.length) return <div className="notice">Phim chưa có tập phát. Vui lòng quay lại sau.</div>;
  return (
    <>
      <div className="section-head"><h2>Danh sách tập</h2></div>
      <div className="servers" aria-label="Chọn server">
        {movie.servers.map((item, index) => (
          <Link
            key={index}
            className={`btn ${index === server ? 'selected' : ''}`}
            aria-current={index === server ? 'true' : undefined}
            href={watch ? `/xem/${slug}/0?server=${index}` : `/phim/${slug}?server=${index}`}
          >
            {item.name}
          </Link>
        ))}
      </div>
      <div className="episodes" aria-label="Chọn tập">
        {movie.servers[server]?.episodes.map((item, index) => (
          <Link
            key={index}
            className={`btn ${watch && index === episode ? 'selected' : ''}`}
            aria-current={watch && index === episode ? 'true' : undefined}
            href={`/xem/${slug}/${index}?server=${server}`}
          >
            {item.name}
          </Link>
        ))}
      </div>
    </>
  );
}
