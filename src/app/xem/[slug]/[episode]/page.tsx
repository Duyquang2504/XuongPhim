import Link from 'next/link';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { pageMovie } from '@/server/page-movie';
import { selectedIndex } from '@/lib/movie-data.mjs';
import { VideoPlayer } from '@/components/player/video-player';
import { EpisodeList } from '@/components/player/episode-list';
import { MovieSeasonPicker } from '@/components/player/movie-season-picker';
import { playbackSelection } from '@/lib/playback-source.mjs';
import { playbackMovie } from '@/server/playback-movie';
import type { SearchParams } from '@/types/movie';

type Props = { params: Promise<{ slug: string; episode: string }>; searchParams: SearchParams };

export async function generateMetadata({ params }: Props) {
  const movie = await pageMovie((await params).slug);
  return { title: `Xem ${movie.title}`, robots: { index: false, follow: true } };
}

export default async function Watch({ params, searchParams }: Props) {
  const { slug, episode: rawEpisode } = await params;
  const query = await searchParams;
  const selection = playbackSelection(query.server);
  const { movie, options, offset, index: server } = await playbackMovie(await pageMovie(slug), selection.nguonc, selection.index);
  const serverId = offset + server;
  const items = movie.servers[server]?.episodes || [];
  const episode = selectedIndex(rawEpisode, items.length);
  const current = items[episode];
  if (rawEpisode !== String(episode) || (query.server !== undefined && query.server !== String(serverId))) {
    redirect(`/xem/${slug}/${episode}?server=${serverId}`);
  }
  const href = (index: number) => `/xem/${slug}/${index}?server=${serverId}`;
  return (
    <>
      <div className="breadcrumb"><Link href={`/phim/${slug}`}>{movie.title}</Link> / Xem phim</div>
      <div className="watch-top">
        <div>
          <div className="eyebrow">Bạn đang xem</div>
          <h1 className="page-title">{movie.title}</h1>
          <span className="subline">{current?.name || 'Chưa có tập phát'}</span>
        </div>
        <Link className="btn" href={`/phim/${slug}`}>Thông tin phim</Link>
      </div>
      <VideoPlayer progress={{ movie_slug: movie.slug, title: movie.title, episode, server: serverId, episode_name: current?.name || "" }} hlsUrl={current?.hlsUrl} url={current?.embedUrl || ''} title={`Xem ${movie.title} - ${current?.name || ''}`} />
      <div className="watch-top watch-controls">
        <div className="actions">
          {episode > 0 && <Link className="btn" href={href(episode - 1)}>Tập trước</Link>}
          {episode < items.length - 1 && <Link className="btn primary" href={href(episode + 1)}>Tập tiếp</Link>}
        </div>
      </div>
      <EpisodeList movie={movie} server={server} episode={episode} offset={offset} options={options} watch seasons={<Suspense fallback={<p className="muted" role="status">Đang tải các phần phim…</p>}><MovieSeasonPicker movie={movie} watch /></Suspense>} />
    </>
  );
}
