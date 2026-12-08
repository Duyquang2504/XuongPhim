import { Listing } from '@/components/catalog/listing';
import { Notice } from '@/components/ui/notice';
import { pageNumber } from '@/lib/movie-data.mjs';
import type { SearchParams } from '@/types/movie';

export const metadata = { title: 'Tìm kiếm phim', robots: { index: false, follow: true } };

export default async function Search({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (typeof params.q === 'string' ? params.q : '').trim().slice(0, 150);
  if (!q) return <Notice title="Bạn muốn xem phim gì?"><p>Nhập tên phim vào ô tìm kiếm ở đầu trang.</p></Notice>;
  const page = pageNumber(params.page);
  return <Listing title={`Kết quả cho “${q}”`} apiPath={`/v1/api/tim-kiem?keyword=${encodeURIComponent(q)}&page=${page}&limit=24`} pathname="/tim-kiem" page={page} query={{ q }} />;
}
