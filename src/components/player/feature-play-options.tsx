import Link from 'next/link';
import { MovieImage } from '@/components/movies/movie-image';
import { NGUONC_SERVER_OFFSET } from '@/lib/playback-source.mjs';
import type { Movie } from '@/types/movie';
import type { PlaybackOption } from '@/server/playback-movie';
import type { CSSProperties } from 'react';
import { cinemaTicketPath } from '@/lib/card-shapes';

export function FeaturePlayOptions({ movie, options, serverId, episode = 0, watch }: { movie: Movie; options: PlaybackOption[]; serverId: number; episode?: number; watch: boolean }) {
  const clipId = `feature-ticket-${movie.slug}`;
  return <section className="feature-play-section" aria-label="Bản phát phim lẻ" style={{ '--feature-ticket-clip': `url("#${clipId}")` } as CSSProperties}>
    <svg className="feature-ticket-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs><clipPath id={clipId} clipPathUnits="objectBoundingBox"><path d={cinemaTicketPath} /></clipPath></defs></svg>
    <div className="feature-play-heading"><div><h2>Chọn hành trình</h2><p>Một tấm vé, một hành trình</p></div></div>
    <div className="feature-play-grid" role="group" aria-label="Chọn bản phim">
      {options.flatMap(option => option.episodeNames.map((name, index) => {
        const playing = watch && option.id === serverId && index === episode;
        const version = option.episodeNames.length > 1 ? name : '';
        return <Link key={`${option.id}-${index}`} className={`feature-play-card${playing ? ' is-playing' : ''}`} href={`/xem/${encodeURIComponent(movie.slug)}/${index}?server=${option.id}`} prefetch={false} scroll={false} aria-current={playing ? 'true' : undefined} aria-label={[`${playing ? 'Đang xem' : 'Xem'} ${movie.title}`, option.name, version].filter(Boolean).join(' · ')}>
          <svg className="feature-ticket-outline" viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true"><path d={cinemaTicketPath} vectorEffect="non-scaling-stroke" /></svg>
          <span className="feature-play-art"><MovieImage src={movie.posterUrl || movie.backdropUrl} alt="" /></span>
          <span className="feature-play-content">
            <span className={`feature-play-source${option.id >= NGUONC_SERVER_OFFSET ? ' source-nc' : ''}`}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="14" width="18" height="6" rx="2" /><path d="M7 7.5h2m-2 9.5h2" /></svg>{option.name}</span>
            <strong className="feature-play-title">{movie.title}</strong>
            <span className="feature-play-bottom"><span className="feature-play-cta"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7Z" /></svg>{playing ? 'Đang phát' : 'Xem bản này'}</span>{version && <span className="feature-play-version">{version}</span>}</span>
          </span>
        </Link>;
      }))}
    </div>
  </section>;
}
