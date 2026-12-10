export interface Movie {
  source?: 'kkphim' | 'nguonc';
  slug: string;
  title: string;
  originalTitle: string;
  posterUrl: string;
  backdropUrl: string;
  quality: string;
  year?: string;
  tmdbScore?: number;
  tmdbId?: string;
  tmdbType?: 'tv' | 'movie';
  seasonNumber?: number;
  series?: { title: string; originalTitle: string; parts: { slug: string; title: string; season: number; year?: string; currentEpisode: string }[] };
  language: string;
  currentEpisode: string;
  totalEpisodes?: string;
  type?: string;
  duration: string;
  description: string;
  director: string;
  cast: string;
  castMembers?: { name: string; character: string; photoUrl: string }[];
  gallery?: { url: string; label: string }[];
  countries?: string[];
  trailerUrl?: string;
  status?: string;
  categories: string[];
  servers: { name: string; episodes: { name: string; embedUrl: string; hlsUrl?: string }[] }[];
}
export interface MovieList { items: Movie[]; totalPages: number | null }
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
