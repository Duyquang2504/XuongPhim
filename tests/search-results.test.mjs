import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMovie, normalizeList } from '../src/lib/movie-data.mjs';
import { sameSearchMovie, mergeSearchMovies, combinedSearch, rankSearchMovies } from '../src/lib/search-results.mjs';
const film = (slug, more = {}) => normalizeMovie({ slug, name: 'Tên phim', year: 2026, ...more });

test('deduplicates provider aliases but keeps remakes and seasons separate', () => {
  const kk = film('kk-slug', { tmdb: { id: '1', type: 'movie' } });
  const nc = film('nc-slug', { tmdb: { id: '1', type: 'movie' } });
  assert.equal(mergeSearchMovies([kk], [nc]).length, 1);
  assert.equal(mergeSearchMovies([kk], [nc])[0].slug, 'kk-slug');
  assert.equal(sameSearchMovie(film('a'), film('b')), true);
  assert.equal(sameSearchMovie(kk, film('b', { year: 2000 })), false);
  assert.equal(sameSearchMovie(kk, film('b', { tmdb: { id: '2' } })), false);
  assert.equal(sameSearchMovie(film('p1', { name: 'Tên (Phần 1)', tmdb: { id: 5, type: 'tv' } }), film('p2', { name: 'Tên (Phần 2)', tmdb: { id: 5, type: 'tv' } })), false);
});
test('NguonC pagination and original metadata are normalized', () => {
  const result = normalizeList({ items: [{ slug: 'nc', name: 'NC', original_name: 'Original', total_episodes: 12 }], paginate: { total_page: 3 } });
  assert.equal(result.totalPages, 3);
  assert.equal(result.items[0].originalTitle, 'Original');
  assert.equal(result.items[0].totalEpisodes, '12');
});
test('title and year identify provider aliases despite inconsistent TMDB metadata', () => {
  const kk = film('hanh-trinh-3', { name: 'Hành Trình 3', origin_name: 'The Journey: Return', tmdb: { id: 100, type: 'tv', season: 1 } });
  const nc = film('hanh-trinh-phan-3', { name: 'Hành Trình (Phần 3)', original_name: 'The Journey: Return', tmdb: { id: 200, type: 'tv', season: 3 } });
  assert.equal(sameSearchMovie(kk, nc), true);
  assert.equal(mergeSearchMovies([kk], [nc]).length, 1);
  assert.equal(sameSearchMovie(kk, { ...nc, year: '2000' }), false);
  assert.equal(sameSearchMovie(kk, { ...nc, title: 'Hành Trình (Phần 2)' }), false);
});
test('quick search ranks relevant exclusive movies above a full page from the other source', () => {
  const primary = Array.from({ length: 24 }, (_, index) => film(`noise-${index}`, { name: `Không liên quan ${index}` }));
  const exact = film('exclusive', { name: 'Hành Trình (Phần 3)' });
  const results = rankSearchMovies(mergeSearchMovies(primary, [exact]), 'hanh trinh 3');
  assert.equal(results.slice(0, 6)[0].slug, 'exclusive');
});

test('explicit matching parts tolerate a one-year release discrepancy without mixing remakes', () => {
  const kk = film('journey-2', { name: 'Hành Trình 2', origin_name: 'The Journey: Prelude', year: 2017, type: 'series' });
  const nc = film('journey-phan-2', { name: 'Hành Trình (Phần 2)', original_name: 'The Journey: Prelude', year: 2016 });
  assert.equal(sameSearchMovie(kk, nc), true);
  assert.equal(sameSearchMovie(nc, kk), true);
  assert.equal(mergeSearchMovies([kk], [nc]).length, 1);
  assert.equal(sameSearchMovie(kk, { ...nc, year: '2000' }), false);
  assert.equal(sameSearchMovie(kk, { ...nc, title: 'Hành Trình (Phần 3)' }), false);
  assert.equal(sameSearchMovie(kk, { ...nc, originalTitle: 'Another Journey' }), false);
  assert.equal(sameSearchMovie(film('a', { name: 'Phim', origin_name: 'Film', year: 2017 }), film('b', { name: 'Phim', origin_name: 'Film', year: 2016 })), false);
});
test('retains exclusive films, suppresses duplicates across pages and survives one outage', async () => {
  const a = film('a', { name: 'A' });
  const b = film('b', { name: 'B' });
  const loaders = [async page => ({ items: page === 1 ? [a] : [], totalPages: 1 }), async page => ({ items: page === 1 ? [b] : [a], totalPages: 2 })];
  assert.deepEqual((await combinedSearch(loaders, 1)).items.map(item => item.slug), ['a', 'b']);
  assert.deepEqual((await combinedSearch(loaders, 2)).items, []);
  const down = async () => { throw new Error('offline'); };
  const partial = await combinedSearch([down, loaders[1]]);
  assert.equal(partial.partial, true);
  assert.equal(partial.items[0].slug, 'b');
  await assert.rejects(combinedSearch([down, down]));
});
