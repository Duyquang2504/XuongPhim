import Link from 'next/link';
export function Pagination({ page, totalPages, hasItems, pathname, query = {} }: { page: number; totalPages: number | null; hasItems: boolean; pathname: string; query?: Record<string, string> }) {
  const href = (number: number) => `${pathname}?${new URLSearchParams({ ...query, page: String(number) })}`;
  const next = page < 10000 && (totalPages ? page < totalPages : hasItems);
  return (
    <nav className="pager" aria-label="Phân trang">
      {page > 1
        ? <Link className="btn" href={href(page - 1)}>Trang trước</Link>
        : <button className="btn" disabled>Trang trước</button>}
      <span className="subline" aria-current="page">Trang {page}{totalPages ? ` / ${totalPages}` : ''}</span>
      {next
        ? <Link className="btn" href={href(page + 1)}>Trang sau</Link>
        : <button className="btn" disabled>Trang sau</button>}
    </nav>
  );
}
