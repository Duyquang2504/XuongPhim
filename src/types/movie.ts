export interface Movie {
  slug: string;
  title: string;
  originalTitle: string;
  posterUrl: string;
  backdropUrl: string;
  quality: string;
  language: string;
  currentEpisode: string;
  duration: string;
  description: string;
  director: string;
  cast: string;
  categories: string[];
  servers: { name: string; episodes: { name: string; embedUrl: string; hlsUrl?: string }[] }[];
}
export interface MovieList { items: Movie[]; totalPages: number | null }
export type SearchParams = Promise<Record<string, string | string[] | undefined>>;
