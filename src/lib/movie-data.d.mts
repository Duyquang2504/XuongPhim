import type { Movie, MovieList } from '../types/movie';
export function safeUrl(value: unknown): string;
export function plainText(value: unknown): string;
export function formatEpisodeName(value: unknown, index?: number): string;
export function isFeatureMovie(movie: Movie): boolean;
export function imageUrl(value: unknown, imageBase?: string): string;
export function normalizeMovie(input: unknown, fallbackSlug?: string, options?: { imageBase?: string; episodes?: unknown }): Movie;
export function normalizeList(input: unknown): MovieList;
export function normalizeDetail(input: unknown, fallbackSlug?: string): Movie | null;
export function normalizeTaxonomy(input: unknown): [string, string][];
export function pageNumber(value: unknown): number;
export function selectedIndex(value: unknown, length: number): number;
export function readFavorites(raw: string | null): Movie[];
export function episodeLabel(movie: Movie): string;
export function episodeStatus(movie: Movie): { label: string; ongoing: boolean };
export function favoriteRecord(movie: Movie): {
  slug: string; name: string; origin_name: string; thumb_url: string;
  poster_url: string; episode_current: string; quality: string;
};
