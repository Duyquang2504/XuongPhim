import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFixtureServer } from '../scripts/fixture-server.mjs';

test('local demo API serves lists, player links, pagination and predictable failures', async () => {
  const server = createFixtureServer();
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', resolve);
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const list = await (await fetch(`${origin}/danh-sach/phim-moi-cap-nhat?page=2`)).json();
    assert.equal(list.pagination.totalPages, 2);
    assert.match(list.items[1].name, /trang 2/);
    const { episodes } = await (await fetch(`${origin}/phim/dem-dien-anh`)).json();
    assert.equal(episodes.length, 2);
    const player = await fetch(episodes[1].server_data[1].link_embed);
    assert.match(await player.text(), /Trình phát demo/);
    assert.equal((await fetch(`${origin}/v1/api/tim-kiem?keyword=loi-api`)).status, 503);
    const empty = await (await fetch(`${origin}/v1/api/tim-kiem?keyword=rong`)).json();
    assert.deepEqual(empty.data.items, []);
    assert.equal((await fetch(`${origin}/phim/khong-ton-tai`)).status, 404);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
