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
