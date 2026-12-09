import { ContinueWatching } from '@/components/history/continue-watching';
import { Suspense } from 'react';
import { connection } from 'next/server';
import { getMovie, getMovies } from '@/services/movie-api';
import { groups } from '@/config/catalog';
import { Hero } from '@/components/movies/hero';
import { MovieShelf } from '@/components/movies/movie-shelf';
import { CategoryRow } from '@/components/movies/category-row';
import { AnimeRow } from '@/components/movies/anime-row';
import { BlockbusterRow } from '@/components/movies/blockbuster-row';
import Loading from './loading';

export default async function Home() {
  await connection();
  const { items } = await getMovies('/danh-sach/phim-moi-cap-nhat?page=1');
  const featured = await Promise.all(items.slice(0, 18).map(movie => getMovie(movie.slug).catch(() => movie)));
  return (
    <div className="home-page">
      {featured.length > 0 && <Hero movies={featured} />}
      <div className="home-content" id="home-content">
      <ContinueWatching />
      <div className="eyebrow">Không gian điện ảnh của bạn</div>
      <MovieShelf title="Mới lên sóng" href="/danh-sach/phim-moi-cap-nhat" movies={items} />
      {groups.slice(0, 3).map(([slug, title]) => (
        <Suspense key={slug} fallback={<Loading />}>
          <CategoryRow slug={slug} title={title} />
        </Suspense>
      ))}
      <Suspense fallback={<Loading />}>
        <AnimeRow />
      </Suspense>
      <Suspense fallback={<Loading />}>
        <BlockbusterRow />
      </Suspense>
      </div>
    </div>
  );
}
