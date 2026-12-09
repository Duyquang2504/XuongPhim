import { permanentRedirect } from 'next/navigation';

export default async function SeriesRedirect({ params }: { params: Promise<{ slug: string }> }) {
  permanentRedirect('/phim/' + encodeURIComponent((await params).slug));
}
