import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatEpisodeName, isFeatureMovie, normalizeMovie, normalizeDetail } from '../src/lib/movie-data.mjs';

test('both providers use consistent episode names without losing specials', () => {
  for (const input of ['1', '01', 'Tập 1', 'Ep. 01', 'Episode 1']) assert.equal(formatEpisodeName(input), 'Tập 1');
  assert.equal(formatEpisodeName('12'), 'Tập 12');
  assert.equal(formatEpisodeName('1.5'), 'Tập 1.5');
  assert.equal(formatEpisodeName('Full'), 'Bản đầy đủ');
  assert.equal(formatEpisodeName('Đặc biệt'), 'Đặc biệt');
  assert.equal(formatEpisodeName('', 3), 'Tập 4');
  const kk = normalizeDetail({ movie: {}, episodes: [{ server_data: [{ name: '01' }] }] });
  const nc = normalizeDetail({ movie: { episodes: [{ items: [{ name: '1' }] }] } });
  assert.equal(kk.servers[0].episodes[0].name, nc.servers[0].episodes[0].name);
});
test('feature layout follows movie metadata and does not mistake a series debut for a film', () => {
  assert.equal(isFeatureMovie(normalizeMovie({ type: 'single' })), true);
  assert.equal(isFeatureMovie(normalizeMovie({ tmdb: { type: 'movie' } })), true);
  const nc = normalizeMovie({ category: { 1: { group: { name: 'Định dạng' }, list: [{ name: 'Phim lẻ' }] } } });
  assert.equal(nc.type, 'single');
  assert.equal(isFeatureMovie(nc), true);
  assert.equal(isFeatureMovie(normalizeMovie({ type: 'series', episode_total: 1, episode_current: 'Full' })), false);
  assert.equal(isFeatureMovie(normalizeMovie({ episode_current: 'Tập 1', episodes: [{ server_data: [{ name: '1' }] }] })), false);
});
