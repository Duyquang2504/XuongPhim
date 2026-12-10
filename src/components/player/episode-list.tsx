import Link from 'next/link';
import type { Movie } from '@/types/movie';
import type { ReactNode } from 'react';
import type { PlaybackOption } from '@/server/playback-movie';
import { ServerPicker } from './server-picker';
import { isFeatureMovie } from '@/lib/movie-data.mjs';
import { FeaturePlayOptions } from './feature-play-options';
export function EpisodeList({ movie, server, episode, watch = false, offset = 0, options, seasons }: { movie: Movie; server: number; episode?: number; watch?: boolean; offset?: number; options: PlaybackOption[]; seasons?: ReactNode }) {
  const slug = encodeURIComponent(movie.slug);
  if (isFeatureMovie(movie)) return options.length ? <FeaturePlayOptions movie={movie} options={options} serverId={offset + server} episode={episode} watch={watch} /> : <div className="notice">Phim chưa có bản phát. Vui lòng quay lại sau.</div>;
  const currentName = movie.servers[server]?.episodes[episode ?? 0]?.name;
  const episodeKey = (name: string) => name.toLocaleLowerCase('vi').replace(/^(tập|tap|episode|ep)\s*/u, '').trim().replace(/^0+(?=\d)/, '');
  const choices = options.map(option => {
    const matched = currentName ? option.episodeNames.findIndex(name => episodeKey(name) === episodeKey(currentName)) : -1;
    const index = matched >= 0 ? matched : 0;
    return { id: option.id, name: option.name, count: option.episodeNames.length,
      href: watch ? `/xem/${slug}/${index}?server=${option.id}` : `/phim/${slug}?server=${option.id}` };
  });
  return (
    <>
      <div className="playback-toolbar">
        {seasons}
        <ServerPicker options={choices} selected={offset + server} />
      </div>
      {!options.length && <div className="notice">Phim chưa có tập phát. Vui lòng quay lại sau.</div>}
      {options.length > 0 && <>
      <div className="section-head"><h2>Danh sách tập</h2></div>
      <div className="episodes" aria-label="Chọn tập">
        {movie.servers[server]?.episodes.map((item, index) => (
          <Link
            key={index}
            className={`btn ${watch && index === episode ? 'selected' : ''}`}
            aria-current={watch && index === episode ? 'true' : undefined}
            href={`/xem/${slug}/${index}?server=${offset + server}`}
          >
            {item.name}
          </Link>
        ))}
      </div>
      </>}
    </>
  );
}
