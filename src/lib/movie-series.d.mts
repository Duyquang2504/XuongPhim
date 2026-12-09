import type { Movie } from '../types/movie';
export function seriesIdentity(movie: Movie): { title: string; originalTitle: string; season: number; key: string } | null;
export function sameSeries(first: Movie, second: Movie): boolean;
export function sortSeriesParts(movies: Movie[]): Movie[];
export function groupMovieSeries(movies: Movie[]): Movie[];
export function totalEpisodeCount(movie: Movie): number | null;
export function seasonOptionLabel(movie: Movie): string;
