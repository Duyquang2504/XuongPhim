import { MovieGrid } from '@/components/movies/movie-grid';
import { Pagination } from '@/components/catalog/pagination';
import { searchMovies } from '@/services/movie-search';
import { Notice } from '@/components/ui/notice';
import { pageNumber } from '@/lib/movie-data.mjs';
import type { SearchParams } from '@/types/movie';

export const metadata = { title: 'Tìm kiếm phim', robots: { index: false, follow: true } };

export default async function Search({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (typeof params.q === 'string' ? params.q : '').trim().slice(0, 150);
  if (!q) return <Notice title="Bạn muốn xem phim gì?"><p>Nhập tên phim vào ô tìm kiếm ở đầu trang.</p></Notice>;
  const page = pageNumber(params.page);
  const data = await searchMovies(q, page);
  return <>
    <div className="eyebrow">Khám phá điện ảnh</div>
    <h1 className="page-title">Kết quả cho “{q}”</h1>
    <p className="muted">Tìm trên KKPhim và NguồnC · Các phim trùng được gộp thành một kết quả.</p>
    {data.partial && <p role="status" className="notice">Một nguồn phim đang tạm gián đoạn. Kết quả từ nguồn còn lại vẫn được hiển thị.</p>}
    {data.items.length ? <MovieGrid movies={data.items} /> : <Notice title="Không tìm thấy phim"><p>Thử một tên phim khác hoặc khám phá danh mục mới.</p></Notice>}
    <Pagination page={page} totalPages={data.totalPages} hasItems={!!data.items.length} pathname="/tim-kiem" query={{ q }} />
  </>;
}
