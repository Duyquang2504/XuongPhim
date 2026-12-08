import { notFound, permanentRedirect } from 'next/navigation';
import { type CatalogKind } from '@/config/catalog';
import { getCatalogTitle } from '@/services/movie-api';
import { Listing } from './listing';
import { pageNumber } from '@/lib/movie-data.mjs';
import type { SearchParams } from '@/types/movie';

export type CatalogProps = { params: Promise<{ slug: string }>; searchParams: SearchParams };

export async function catalogMetadata(kind: CatalogKind, params: CatalogProps['params']) {
  const { slug } = await params;
  return { title: (await getCatalogTitle(kind, slug)) || 'Danh sách phim', alternates: { canonical: `/${kind}/${slug}` } };
}

export async function CatalogPage({ kind, params, searchParams }: CatalogProps & { kind: CatalogKind }) {
  const { slug } = await params;
  if (kind === 'the-loai' && slug === 'phim-hai') permanentRedirect('/the-loai/hai-huoc');
  const title = await getCatalogTitle(kind, slug);
  if (!title) notFound();
  const page = pageNumber((await searchParams).page);
  const path = slug === 'phim-moi-cap-nhat' && kind === 'danh-sach'
    ? '/danh-sach/phim-moi-cap-nhat' : `/v1/api/${kind}/${slug}`;
  return <Listing title={title} apiPath={`${path}?page=${page}`} pathname={`/${kind}/${slug}`} page={page} />;
}
