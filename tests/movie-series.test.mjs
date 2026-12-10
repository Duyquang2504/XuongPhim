import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMovie } from '../src/lib/movie-data.mjs';
import { groupMovieSeries, sameSeries, seriesIdentity, sortSeriesParts, totalEpisodeCount, seasonOptionLabel } from '../src/lib/movie-series.mjs';

const part = (season, overrides = {}) => normalizeMovie({
  slug: `tran-chien-xuyen-vu-tru-phan-${season}`, name: `Trận Chiến Xuyên Vũ Trụ (Phần ${season})`,
  origin_name: `Stargate Atlantis (Season ${season})`, tmdb: { id: '2290', type: 'tv', season },
  thumb_url: 'https://example.com/shared.webp', ...overrides,
});

test('five seasons become one card with ordered parts and a stable original slug', () => {
  const input = [5, 4, 3, 2, 1].map(number => part(number));
  const grouped = groupMovieSeries(input);
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].series.title, 'Trận Chiến Xuyên Vũ Trụ');
  assert.equal(grouped[0].series.originalTitle, 'Stargate Atlantis');
  assert.equal(grouped[0].slug, 'tran-chien-xuyen-vu-tru-phan-1');
  assert.deepEqual(grouped[0].series.parts.map(movie => movie.season), [1, 2, 3, 4, 5]);
  assert.equal(input[0].title, 'Trận Chiến Xuyên Vũ Trụ (Phần 5)');
  assert.deepEqual(groupMovieSeries(grouped), grouped);
});

test('matching TMDB TV IDs join different translated titles but conflicting IDs stay separate', () => {
  assert.equal(sameSeries(part(1), part(2, { name: 'Tên dịch khác (Phần 2)' })), true);
  assert.equal(sameSeries(part(1), part(2, { tmdb: { id: '9999', type: 'tv', season: 2 } })), false);
  assert.equal(groupMovieSeries([part(1), part(2, { tmdb: { id: '9999', type: 'tv', season: 2 } })]).length, 2);
});

test('artwork alone and unmarked numeric titles never establish a series', () => {
  const first = normalizeMovie({ slug: 'film-a', name: '1917', thumb_url: 'https://example.com/shared.webp' });
  const second = normalizeMovie({ slug: 'film-b', name: '2012', thumb_url: 'https://example.com/shared.webp' });
  assert.equal(seriesIdentity(first), null);
  assert.equal(sameSeries(first, second), false);
  assert.equal(groupMovieSeries([first, second]).length, 2);
});

test('explicit part titles support missing TMDB metadata and natural season ordering', () => {
  const movies = [10, 2, 1].map(season => part(season, { tmdb: {} }));
  assert.deepEqual(sortSeriesParts(movies).map(movie => seriesIdentity(movie).season), [1, 2, 10]);
  assert.equal(groupMovieSeries(movies).length, 1);
  assert.equal(sortSeriesParts([movies[0], movies[0]]).length, 1);
  assert.equal(groupMovieSeries([movies[0]])[0].series.parts.length, 1);
});

test('normalization preserves season zero and ignores null, malformed and missing seasons', () => {
  assert.equal(part(0).seasonNumber, 0);
  for (const season of [null, undefined, '', -1, 'bad', 1.5]) {
    assert.equal(normalizeMovie({ tmdb: { season } }).seasonNumber, undefined);
  }
});

test('explicit names and slugs override incorrect default season metadata', () => {
  for (const season of [2, 3, 7, 10]) {
    assert.equal(seriesIdentity(part(season, { tmdb: { type: 'tv', season: 1 } })).season, season);
    const numbered = normalizeMovie({ slug: `timeline-${season}`, name: `Dòng Thời Gian ${season}`, origin_name: 'Timeline', type: 'series', tmdb: { type: 'tv', season: 1 } });
    assert.equal(seriesIdentity(numbered).season, season);
    assert.equal(seriesIdentity(numbered).title, 'Dòng Thời Gian');
  }
  assert.equal(seriesIdentity(normalizeMovie({ slug: 'timeline-phan-7', name: 'Dòng Thời Gian', tmdb: { season: 1 } })).season, 7);
  assert.equal(seriesIdentity(normalizeMovie({ slug: 'timeline', name: 'Dòng Thời Gian', origin_name: 'Timeline (Season 4)', tmdb: { season: 1 } })).season, 4);
  assert.equal(seriesIdentity(normalizeMovie({ slug: 'apollo-13', name: 'Apollo 13', tmdb: { type: 'movie' } })), null);
  assert.equal(seriesIdentity(part(0, { tmdb: { type: 'tv', season: 1 } })).season, 0);
});

test('provider aliases do not duplicate parts and keep the currently opened slug', () => {
  const current = normalizeMovie({ slug: 'timeline-3', name: 'Dòng Thời Gian 3', origin_name: 'Timeline: Return', tmdb: { id: 100, type: 'tv', season: 1 } });
  const alias = normalizeMovie({ slug: 'timeline-phan-3', name: 'Dòng Thời Gian (Phần 3)', original_name: 'Timeline: Return', tmdb: { id: 200, type: 'tv', season: 3 } });
  assert.equal(sameSeries(current, alias), true);
  assert.deepEqual(sortSeriesParts([current, alias]).map(movie => movie.slug), ['timeline-3']);
});

test('season dropdown labels include the title, year and true total rather than loaded episodes', () => {
  const movie = part(1, { year: 2004, episode_total: '20' });
  assert.equal(seasonOptionLabel(movie), 'Trận Chiến Xuyên Vũ Trụ (Phần 1) · 2004 · 20 tập');
  assert.equal(totalEpisodeCount(part(2, { episode_current: 'Hoàn Tất (20/20)' })), 20);
  assert.equal(totalEpisodeCount(part(3, { episode_total: '24 Tập' })), 24);
  const unknown = part(4, { episode_current: 'Tập 5', episode_total: '?', episodes: [{ server_data: [{ name: '1' }] }] });
  assert.equal(totalEpisodeCount(unknown), null);
  assert.match(seasonOptionLabel(unknown), /Đang cập nhật số tập$/);
});
