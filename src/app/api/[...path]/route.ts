import { proxyRequest } from '@/server/upstream.mjs';
export const runtime = 'nodejs';
export async function GET(request: Request) {
  return proxyRequest(request, process.env.MOVIE_API_BASE_URL);
}
