import { nguoncErrorCode, nguoncErrorDetails, nguoncTarget, requestNguonc } from '@/server/nguonc-upstream.mjs';

export async function GET(request: Request) {
  const result: Record<string, unknown> = { status: 'ok', application: 'xuong-phim', framework: 'nextjs' };
  if (new URL(request.url).searchParams.get('check') === 'nguonc') {
    let target: URL | undefined;
    try {
      const base = process.env.NGUONC_API_BASE_URL || undefined;
      target = nguoncTarget('films/search', base);
      const data = await requestNguonc('films/search?keyword=phim&page=1', base, { fresh: true });
      result.nguonc = { available: !!data, host: target.hostname, path: target.pathname, code: data ? 'OK' : 'HTTP_404' };
    } catch (error) {
      result.nguonc = { available: false, host: target?.hostname, path: target?.pathname, code: nguoncErrorCode(error), details: nguoncErrorDetails(error) };
    }
    if (new URL(request.url).searchParams.get('compare') === '1') {
      const base = process.env.NGUONC_API_BASE_URL || undefined;
      const probes = [
        { name: 'searchGet', path: 'films/search?keyword=phim&page=1', method: 'get' as const },
        { name: 'searchPost', path: 'films/search?keyword=phim&page=1', method: 'post' as const },
        { name: 'detailGet', path: 'film/hoa-thien-cot', method: 'get' as const },
      ];
      result.nguoncEndpoints = Object.fromEntries(await Promise.all(probes.map(async probe => {
        try {
          const data = await requestNguonc(probe.path, base, { fresh: true, searchMethod: probe.method });
          return [probe.name, { available: !!data, code: data ? 'OK' : 'HTTP_404' }];
        } catch (error) {
          return [probe.name, { available: false, code: nguoncErrorCode(error), details: nguoncErrorDetails(error) }];
        }
      })));
    }
  }
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
