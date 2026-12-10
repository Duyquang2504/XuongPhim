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
  }
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
