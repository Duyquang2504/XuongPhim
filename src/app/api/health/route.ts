import { nguoncErrorCode, nguoncTarget, requestNguonc } from '@/server/nguonc-upstream.mjs';

export async function GET(request: Request) {
  const result: Record<string, unknown> = { status: 'ok', application: 'phim-dem', framework: 'nextjs' };
  if (new URL(request.url).searchParams.get('check') === 'nguonc') {
    try {
      const base = process.env.NGUONC_API_BASE_URL || undefined;
      const host = nguoncTarget('films/search', base).hostname;
      const data = await requestNguonc('films/search?keyword=phim&page=1', base, { fresh: true });
      result.nguonc = { available: !!data, host, code: data ? 'OK' : 'HTTP_404' };
    } catch (error) {
      result.nguonc = { available: false, code: nguoncErrorCode(error) };
    }
  }
  return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
}
