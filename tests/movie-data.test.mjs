import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeMovie, normalizeList, normalizeDetail, normalizeTaxonomy, imageUrl, safeUrl, readFavorites, favoriteRecord, selectedIndex, pageNumber } from '../src/lib/movie-data.mjs';

test('normalizes upstream metadata, episode links and HTML descriptions', () => {
  const movie = normalizeMovie({ slug: 'a-film', name: 'Tên phim', content: '<p>Một &amp; hai</p>',
    origin_name: 'Original title', lang: 'Vietsub', episode_current: 'Tập 2', actor: ['Actor A'],
    director: ['A', 'B'], category: [{ name: 'Hành động', slug: 'hanh-dong' }],
    episodes: [{ server_name: 'Server 1', server_data: [{ name: '1', link_embed: 'https://player.example/1' }] }],
  });
  assert.equal(movie.title, 'Tên phim');
  assert.equal(movie.description, 'Một & hai');
  assert.equal(movie.director, 'A, B');
  assert.equal(movie.originalTitle, 'Original title');
  assert.equal(movie.language, 'Vietsub');
  assert.equal(movie.currentEpisode, 'Tập 2');
  assert.equal(movie.cast, 'Actor A');
  assert.deepEqual(movie.categories, ['Hành động']);
  assert.equal(movie.servers[0].episodes[0].embedUrl, 'https://player.example/1');
});

test('malformed and missing API fields do not break rendering', () => {
  assert.deepEqual(normalizeList(null), { items: [], totalPages: null });
  assert.deepEqual(normalizeMovie({ episodes: [null, { server_data: [null] }] }).servers[1].episodes, [{ name: 'Tập 1', embedUrl: '', hlsUrl: '' }]);
  assert.deepEqual(normalizeList({ items: [null, {}, { slug: 'ok' }], pagination: { totalPages: '3' } }).items.map(m => m.slug), ['ok']);
  assert.equal(normalizeList({ data: { params: { pagination: { totalItems: 49, totalItemsPerPage: 24 } } } }).totalPages, 3);
});

test('unsafe embed and image URLs are dropped', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,test', '/relative', null]) assert.equal(safeUrl(value), '');
  assert.equal(normalizeMovie({ thumb_url: 'javascript:bad', episodes: [{ server_data: [{ link_embed: 'data:text/html,bad' }] }] }).servers[0].episodes[0].embedUrl, '');
});

test('KKPhim detail combines top-level episodes with movie metadata', () => {
  const movie = normalizeDetail({ status: true, movie: { slug: 'movie', name: 'Movie' }, episodes: [
    { server_name: 'Vietsub', server_data: [{ name: 'Full', link_embed: 'https://player.example/full', link_m3u8: 'https://cdn.example/full.m3u8' }] },
  ] });
  assert.equal(movie.servers[0].name, 'Vietsub');
  assert.equal(movie.servers[0].episodes[0].hlsUrl, 'https://cdn.example/full.m3u8');
  assert.equal(movie.servers[0].episodes[0].embedUrl, 'https://player.example/full');
  assert.equal(normalizeDetail({ status: true }), null);
  assert.equal(normalizeDetail({ movie: [] }), null);
});

test('v1 list resolves image filenames and derives total pages from nested pagination', () => {
  const list = normalizeList({ status: 'success', data: {
    APP_DOMAIN_CDN_IMAGE: 'https://phimimg.com',
    items: [{ slug: 'movie', name: 'Movie', poster_url: 'poster.jpg', thumb_url: 'backdrop.jpg' }],
    params: { pagination: { totalItems: 50, totalItemsPerPage: 24, currentPage: 1 } },
  } });
  assert.equal(list.totalPages, 3);
  assert.equal(list.items[0].posterUrl, 'https://phimimg.com/upload/vod/poster.jpg');
  assert.equal(list.items[0].backdropUrl, 'https://phimimg.com/upload/vod/backdrop.jpg');
  assert.equal(normalizeList({ data: { items: [], params: { pagination: { totalItems: 0, totalItemsPerPage: 24 } } } }).totalPages, 1);
  assert.equal(imageUrl('image.jpg', 'https://phimapi.com/uploads/movies/'), 'https://phimapi.com/uploads/movies/image.jpg');
  assert.equal(imageUrl('/upload/vod/2026/image.jpg'), 'https://phimimg.com/upload/vod/2026/image.jpg');
  assert.equal(imageUrl('upload/vod/2026/image.jpg', 'https://phimimg.com'), 'https://phimimg.com/upload/vod/2026/image.jpg');
  assert.equal(imageUrl('javascript:alert(1)'), '');
});

test('taxonomy supports KKPhim data.items and legacy raw arrays', () => {
  const items = [{ slug: 'hai-huoc', name: 'Hài hước' }, null, { slug: '../bad', name: 'Invalid' }];
  assert.deepEqual(normalizeTaxonomy({ status: 'success', data: { items } }), [['hai-huoc', 'Hài hước']]);
  assert.deepEqual(normalizeTaxonomy(items), [['hai-huoc', 'Hài hước']]);
});

test('legacy favorites survive read/write and damaged storage is ignored', () => {
  const original = { slug: 'phim-cu', name: 'Phim cũ', thumb_url: 'https://example.com/poster.jpg', current_episode: 'Tập 2' };
  const all = readFavorites(JSON.stringify([original, original, null, { slug: '../invalid' }]));
  assert.equal(all.length, 1);
  assert.equal(all[0].title, 'Phim cũ');
  const restored = readFavorites(JSON.stringify(all.map(favoriteRecord)));
  assert.equal(restored[0].posterUrl, original.thumb_url);
  assert.equal(restored[0].currentEpisode, 'Tập 2');
  assert.deepEqual(readFavorites('{broken'), []);
  assert.deepEqual(readFavorites('{}'), []);
});

test('pagination and player indices reject invalid inputs', () => {
  for (const input of [-1, 'bad', 1.5, Infinity, ['2']]) {
    assert.equal(selectedIndex(input, 2), 0);
  }
  assert.equal(selectedIndex('1', 2), 1);
  assert.equal(selectedIndex('2', 2), 0);
  assert.equal(pageNumber('0'), 1);
  assert.equal(pageNumber('20000'), 10000);
});
