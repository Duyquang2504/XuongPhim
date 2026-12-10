import { searchMovies } from '@/services/movie-search';

export async function GET(request: Request) {
  const keyword = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 150);
  if (keyword.length < 2) return Response.json({ items: [], partial: false });
  try {
    const result = await searchMovies(keyword);
    return Response.json({ items: result.items.slice(0, 6).map(movie => ({
      slug: movie.slug, title: movie.series?.title || movie.title,
      originalTitle: movie.originalTitle, posterUrl: movie.posterUrl, year: movie.year,
    })), partial: result.partial }, { headers: { 'Cache-Control': 'public, max-age=60' } });
  } catch {
    return Response.json({ message: 'Chưa tải được tìm kiếm nhanh. Nhấn Enter để thử tìm lại.' }, { status: 502 });
  }
}
