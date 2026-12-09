"use client";
import Link from 'next/link';
import Form from 'next/form';
import { AccountButton } from '@/components/account/account-provider';
import { usePathname, useSearchParams } from 'next/navigation';
const links = [['/', 'Khám phá'], ['/danh-sach/phim-bo', 'Phim bộ'], ['/danh-sach/phim-le', 'Phim lẻ'], ['/danh-sach/hoat-hinh', 'Hoạt hình'], ['/yeu-thich', 'Yêu thích']];
export function Header() {
  const pathname = usePathname();
  const query = useSearchParams().get('q') || '';
  return (
    <header>
      <div className="bar">
        <Link className="logo" href="/" aria-label="Phim Đêm — trang chủ">
          <b className="mark">▶</b>PHIM<span>ĐÊM</span>
        </Link>
        <nav aria-label="Điều hướng chính">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className={pathname === href ? 'active' : ''} aria-current={pathname === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <Form className="search" action="/tim-kiem">
          <input
            key={query}
            defaultValue={query}
            name="q"
            type="search"
            placeholder="Tìm bộ phim của bạn…"
            aria-label="Tìm kiếm phim"
            maxLength={150}
            required
          />
          <button aria-label="Tìm kiếm">⌕</button>
        </Form>
        <AccountButton />
      </div>
    </header>
  );
}
