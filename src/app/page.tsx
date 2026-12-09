import Link from 'next/link';
import { ContinueWatching } from '@/components/history/continue-watching';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { getMovies } from '@/services/movie-api';
import { groups } from '@/config/catalog';
import { Hero } from '@/components/movies/hero';
import { MovieGrid } from '@/components/movies/movie-grid';
import { CategoryRow } from '@/components/movies/category-row';
import { Notice } from '@/components/ui/notice';
import Loading from './loading';

export default async function Home() {
  await connection();
  const { items } = await getMovies('/danh-sach/phim-moi-cap-nhat?page=1');
  return (
    <>
      {items[0] && <Hero movie={items[0]} />}
      <ContinueWatching />
      <div className="eyebrow">Không gian điện ảnh của bạn</div>
      <div className="section-head">
        <h2>Mới lên sóng</h2>
        <Link href="/danh-sach/phim-moi-cap-nhat">Xem tất cả</Link>
      </div>
      {items.length ? <MovieGrid movies={items.slice(0, 12)} /> : <Notice title="Chưa có phim"><p>Nguồn phim chưa có nội dung để hiển thị.</p></Notice>}
      {groups.slice(0, 3).map(([slug, title]) => (
        <Suspense key={slug} fallback={<Loading />}>
          <CategoryRow slug={slug} title={title} />
        </Suspense>
      ))}
    </>
  );
}
