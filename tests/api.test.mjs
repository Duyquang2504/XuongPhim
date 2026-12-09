import {test} from 'node:test';
import assert from 'node:assert/strict';
import { apiTarget, proxyRequest } from '../src/server/upstream.mjs';
const worker = { fetch: proxyRequest };
test('proxy only accepts supported movie paths',()=>{
 assert.equal(apiTarget(new URL('https://site/api/../../secret')),null);
 assert.equal(apiTarget(new URL('https://site/api/films/unknown')),null);
 assert.equal(apiTarget(new URL('https://site/api/phim/a-film')).hostname,'phimapi.com');
});
test('normalizes pagination and preserves encoded search',()=>{
 const u=apiTarget(new URL('https://site/api/v1/api/tim-kiem?keyword=%3Cscript%3E&page=-4&token=secret'));
 assert.equal(u.searchParams.get('page'),'1');assert.equal(u.searchParams.get('keyword'),'<script>');assert.equal(u.searchParams.has('token'),false);
});
test('returns readable upstream errors',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>{throw Error('unavailable');};
 try {const r=await worker.fetch(new Request('https://site/api/danh-sach/phim-moi-cap-nhat'));assert.equal(r.status,502);assert.ok((await r.json()).message);}finally{globalThis.fetch=original;}
});
test('forwards real movie JSON without changing episode links',async()=>{
 const original=globalThis.fetch;
 const fixture={status:true,movie:{slug:'a-film'},episodes:[{server_name:'Vietsub',server_data:[{name:'1',link_embed:'https://player.example/watch/1',link_m3u8:'https://cdn.example/1.m3u8'}]}]};
 let target;
 globalThis.fetch=async u=>{target=String(u);return Response.json(fixture)};
 try{const r=await worker.fetch(new Request('https://site/api/phim/a-film'));assert.equal(r.status,200);assert.deepEqual(await r.json(),fixture);assert.equal(new URL(target).pathname,'/phim/a-film');assert.equal(r.headers.get('cache-control'),'public, max-age=60');}finally{globalThis.fetch=original;}
});
test('rejects methods and unsupported endpoints before fetching',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>{throw Error('must not fetch');};
 try{assert.equal((await worker.fetch(new Request('https://site/api/danh-sach/phim-moi-cap-nhat',{method:'POST'}))).status,405);assert.equal((await worker.fetch(new Request('https://site/api/private'))).status,404);}finally{globalThis.fetch=original;}
});

test('anime endpoint fixes animation and Japan, caps twenty films and preserves pagination', () => {
 const url=apiTarget(new URL('https://site/api/anime?page=2&limit=100&country=trung-quoc&token=secret'));
 assert.equal(url.pathname,'/v1/api/danh-sach/hoat-hinh');
 assert.equal(url.searchParams.get('country'),'nhat-ban');
 assert.equal(url.searchParams.get('page'),'2');
 assert.equal(url.searchParams.get('limit'),'20');
 assert.equal(url.searchParams.get('sort_field'),'modified.time');
 assert.equal(url.searchParams.get('sort_type'),'desc');
 assert.equal(url.searchParams.has('token'),false);
 const defaults=apiTarget(new URL('https://site/api/anime?page=-1'));
 assert.equal(defaults.searchParams.get('page'),'1');
 assert.equal(defaults.searchParams.get('limit'),'20');
});

test('anime proxy forwards the curated upstream request and rejects writes', async () => {
 const original=globalThis.fetch;
 let target;
 globalThis.fetch=async url=>{target=new URL(url);return Response.json({status:'success',data:{items:[]}});};
 try {
  const response=await worker.fetch(new Request('https://site/api/anime?page=3'));
  assert.equal(response.status,200);
  assert.equal(target.pathname,'/v1/api/danh-sach/hoat-hinh');
  assert.equal(target.searchParams.get('country'),'nhat-ban');
  assert.equal(target.searchParams.get('page'),'3');
  assert.equal((await worker.fetch(new Request('https://site/api/anime',{method:'POST'}))).status,405);
 } finally {globalThis.fetch=original;}
});

test('Western action endpoint locks both filters and limits results to twenty', () => {
 const url=apiTarget(new URL('https://site/api/bom-tan-au-my?page=2&limit=100&country=nhat-ban&category=tinh-cam&token=secret'));
 assert.equal(url.pathname,'/v1/api/the-loai/hanh-dong');
 assert.equal(url.searchParams.get('country'),'au-my');
 assert.equal(url.searchParams.get('category'),'hanh-dong');
 assert.equal(url.searchParams.get('limit'),'20');
 assert.equal(url.searchParams.get('page'),'2');
 assert.equal(url.searchParams.get('sort_field'),'modified.time');
 assert.equal(url.searchParams.has('token'),false);
 const defaults=apiTarget(new URL('https://site/api/bom-tan-au-my'));
 assert.equal(defaults.searchParams.get('limit'),'20');
 assert.equal(defaults.searchParams.get('page'),'1');
});

test('Western action proxy reads the filtered source and rejects writes', async () => {
 const original=globalThis.fetch;
 let target;
 globalThis.fetch=async url=>{target=new URL(url);return Response.json({status:'success',data:{items:[]}});};
 try {
  const response=await worker.fetch(new Request('https://site/api/bom-tan-au-my'));
  assert.equal(response.status,200);
  assert.equal(target.searchParams.get('country'),'au-my');
  assert.equal(target.pathname,'/v1/api/the-loai/hanh-dong');
  assert.equal((await worker.fetch(new Request('https://site/api/bom-tan-au-my',{method:'POST'}))).status,405);
 } finally {globalThis.fetch=original;}
});
