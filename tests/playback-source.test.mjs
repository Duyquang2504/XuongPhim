import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playbackSelection } from '../src/lib/playback-source.mjs';
import { normalizeDetail } from '../src/lib/movie-data.mjs';

test('saved server IDs preserve provider and legacy history', () => {
  assert.deepEqual(playbackSelection('1'), { nguonc: false, offset: 0, index: 1 });
  assert.deepEqual(playbackSelection('1001'), { nguonc: true, offset: 1000, index: 1 });
  for (const value of [undefined, ['1000'], '-1', 'Infinity', '2000']) {
    assert.deepEqual(playbackSelection(value), { nguonc: false, offset: 0, index: 0 });
  }
});
test('NguonC episodes normalize to playable safe URLs', () => {
  const movie = normalizeDetail({ status: 'success', movie: { slug: 'demo', episodes: [{ server_name: 'Vietsub #1', items: [{ name: '1', embed: 'https://example.com/1' }, { name: '2', embed: 'javascript:alert(1)' }] }] } });
  assert.equal(movie.servers[0].name, 'Vietsub #1');
  assert.equal(movie.servers[0].episodes[0].embedUrl, 'https://example.com/1');
  assert.equal(movie.servers[0].episodes[1].embedUrl, '');
});
