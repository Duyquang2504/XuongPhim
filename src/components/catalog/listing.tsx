import { getMovies, getCatalogOptions } from '@/services/movie-api';
import { MovieGrid } from '@/components/movies/movie-grid';
import { Filters } from './filters';
import { Pagination } from './pagination';
import { Notice } from '@/components/ui/notice';
export async function Listing({ title, apiPath, pathname, page, query }: { title: string; apiPath: string; pathname: string; page: number; query?: Record<string, string> }) {
  const [data, options] = await Promise.all([getMovies(apiPath), getCatalogOptions()]);
  return (
    <>
      <div className="eyebrow">Khám phá điện ảnh</div>
      <h1 className="page-title">{title}</h1>
      <p className="muted">Chọn một câu chuyện cho thời gian của bạn.</p>
      <Filters options={options} />
      {data.items.length ? (
        <>
          <MovieGrid movies={data.items} />
          <Pagination
            page={page}
            totalPages={data.totalPages}
            hasItems={!!data.items.length}
            pathname={pathname}
            query={query}
          />
        </>
      ) : (
        <Notice title="Không tìm thấy phim">
          <p>Thử một tên phim khác hoặc khám phá danh mục mới.</p>
        </Notice>
      )}
    </>
  );
}
