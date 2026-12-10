import 'server-only';
import { cache } from 'react';
import type { Movie } from '@/types/movie';
import { NGUONC_SERVER_OFFSET } from '@/lib/playback-source.mjs';
import { getNguoncMovie, searchNguonc } from '@/services/nguonc-api';
import { sameSearchMovie } from '@/lib/search-results.mjs';

const nguoncServers = cache(async (movie: Movie) => {
  if (movie.source === 'nguonc') return movie;
  const direct = await getNguoncMovie(movie.slug);
  if (direct && sameSearchMovie(movie, direct)) return direct;
  const queries = [...new Set([movie.originalTitle, movie.title].filter(Boolean))];
  for (const query of queries) {
    let page = 1;
    let totalPages = 1;
    do {
      const result = await searchNguonc(query, page);
      totalPages = result.totalPages;
      for (const candidate of result.items.filter(item => sameSearchMovie(movie, item))) {
        const detail = await getNguoncMovie(candidate.slug);
        if (detail && sameSearchMovie(movie, detail) && detail.servers.some(server => server.episodes.some(episode => episode.embedUrl || episode.hlsUrl))) return detail;
      }
      page++;
    } while (page <= totalPages);
  }
  return null;
});

export type PlaybackOption = { id: number; name: string; episodeNames: string[] };

export async function playbackMovie(movie: Movie, nguonc: boolean, requestedIndex = 0) {
  const alternate = await nguoncServers(movie).catch(() => null);
  const matches = alternate && sameSearchMovie(movie, alternate);
  const providers = [
    { offset: 0, tag: 'KK', servers: movie.source === 'nguonc' ? [] : movie.servers },
    { offset: NGUONC_SERVER_OFFSET, tag: 'NC', servers: matches ? alternate.servers : [] },
  ];
  const options: PlaybackOption[] = providers.flatMap(provider => provider.servers.flatMap((server, index) =>
    server.episodes.some(ep => ep.embedUrl || ep.hlsUrl) ? [{
      id: provider.offset + index,
      name: server.name + ' (' + provider.tag + ')',
      episodeNames: server.episodes.map(ep => ep.name),
    }] : []));
  const requestedId = (nguonc ? NGUONC_SERVER_OFFSET : 0) + requestedIndex;
  const selected = options.find(option => option.id === requestedId) || options[0];
  const offset = selected && selected.id >= NGUONC_SERVER_OFFSET ? NGUONC_SERVER_OFFSET : 0;
  return {
    movie: { ...movie, servers: providers.find(provider => provider.offset === offset)!.servers },
    offset, index: selected ? selected.id - offset : 0, options,
  };
}
