import { CatalogPage, catalogMetadata, type CatalogProps } from '@/components/catalog/catalog-page';
export async function generateMetadata({ params }: CatalogProps) {
  return catalogMetadata('quoc-gia', params);
}
export default function Page(props: CatalogProps) {
  return <CatalogPage {...props} kind="quoc-gia" />;
}
