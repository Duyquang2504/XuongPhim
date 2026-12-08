import { notFound } from 'next/navigation';
import { getMovie, MovieNotFoundError } from '@/services/movie-api';
export async function pageMovie(slug: string) {
  try { return await getMovie(slug); }
  catch (error) { if (error instanceof MovieNotFoundError) notFound(); throw error; }
}
