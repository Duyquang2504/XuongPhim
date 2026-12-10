import type { Movie, MovieList } from '../types/movie';
export function sameSearchMovie(a: Movie, b: Movie): boolean;
export function mergeSearchMovies(primary: Movie[], secondary: Movie[]): Movie[];
export function rankSearchMovies(items: Movie[], keyword: string): Movie[];
export function combinedSearch(loaders: ((page: number) => Promise<MovieList>)[], page?: number): Promise<MovieList & { partial: boolean }>;
