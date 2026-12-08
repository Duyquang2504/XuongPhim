import Link from 'next/link';
import { getMovies } from '@/services/movie-api';
import { MovieGrid } from './movie-grid';
export async function CategoryRow({ slug, title }: { slug: string; title: string }) {
  const data = await getMovies(`/v1/api/danh-sach/${slug}?page=1`).catch(() => null);
  return (
    <section>
      <div className="section-head">
        <h2>{title}</h2>
        <Link href={`/danh-sach/${slug}`}>Xem tất cả</Link>
      </div>
      {data ? (
        data.items.length
          ? <MovieGrid movies={data.items.slice(0, 6)} />
          : <p className="muted">Chưa có phim trong danh mục này.</p>
      ) : (
        <p className="muted">Chưa tải được danh mục này. <Link href={`/danh-sach/${slug}`}>Thử mở danh sách</Link></p>
      )}
    </section>
  );
}
