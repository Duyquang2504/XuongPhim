export function apiTarget(input) {
  const path=input.pathname.slice(4);
  if(!/^\/(films\/(phim-moi-cap-nhat|search|(?:danh-sach|the-loai|quoc-gia)\/[a-z0-9-]+)|film\/[a-z0-9-]+)$/.test(path)) return null;
  const url=new URL('https://phim.nguonc.com/api'+path);
  const page=Math.min(10000,Math.max(1,parseInt(input.searchParams.get('page')||'1',10)||1));
  url.searchParams.set('page',String(page));
  if(path==='/films/search')url.searchParams.set('keyword',(input.searchParams.get('keyword')||'').slice(0,150));
  return url;
}
export default {async fetch(request){
  const url=new URL(request.url);
  if(request.method!=='GET')return new Response('Method not allowed',{status:405});
  if(url.pathname.startsWith('/api/')){
    const target=apiTarget(url);
    if(!target)return Response.json({message:'Đường dẫn không hợp lệ.'},{status:404});
    try{
      const response=await fetch(target,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw Error('upstream '+response.status);
      const data=await response.json();
      return Response.json(data,{headers:{'Cache-Control':'public, max-age=60','X-Content-Type-Options':'nosniff'}});
    }catch{return Response.json({message:'Nguồn phim hiện chưa phản hồi. Vui lòng thử lại sau.'},{status:502});}
  }
  return new Response(HTML,{headers:{'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
}};
