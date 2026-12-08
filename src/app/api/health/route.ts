export function GET() {
  return Response.json({ status: 'ok', application: 'phim-dem', framework: 'nextjs' }, { headers: { 'Cache-Control': 'no-store' } });
}
