import { CatalogPage, catalogMetadata, type CatalogProps } from '@/components/catalog/catalog-page';
export async function generateMetadata({ params }: CatalogProps) {
  return catalogMetadata('danh-sach', params);
}
export default function Page(props: CatalogProps) {
  return <CatalogPage {...props} kind="danh-sach" />;
}
