"use client";
import Link from 'next/link';
import { SearchBox } from './search-box';
import { AccountButton } from '@/components/account/account-provider';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Brand } from './brand';
const links = [['/', 'Khám phá'], ['/danh-sach/phim-bo', 'Phim bộ'], ['/danh-sach/phim-le', 'Phim lẻ'], ['/danh-sach/hoat-hinh', 'Hoạt hình'], ['/yeu-thich', 'Yêu thích']];
function subscribeScroll(listener: () => void) {
  window.addEventListener('scroll', listener, { passive: true });
  return () => window.removeEventListener('scroll', listener);
}
const scrollSnapshot = () => window.scrollY > 32;
const serverScrollSnapshot = () => false;
export function Header() {
  const pathname = usePathname();
  const overlayHeader = pathname === '/' || pathname.startsWith('/phim/');
  const query = useSearchParams().get('q') || '';
  const [panel, setPanel] = useState<'account' | 'navigation' | 'search' | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const scrolled = useSyncExternalStore(subscribeScroll, scrollSnapshot, serverScrollSnapshot);
  const close = () => setPanel(null);
  useEffect(() => {
    if (!panel) return;
    const focusFrame = panel === 'search' ? requestAnimationFrame(() => headerRef.current?.querySelector<HTMLInputElement>('.search input')?.focus()) : null;
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setPanel(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPanel(null);
        requestAnimationFrame(() => headerRef.current?.querySelector<HTMLButtonElement>(`[aria-controls="${panel === 'account' ? 'account-panel' : panel === 'search' ? 'header-search' : 'mobile-navigation'}"]`)?.focus());
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { if (focusFrame !== null) cancelAnimationFrame(focusFrame); document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [panel]);
  return (
    <header ref={headerRef} className={`site-header${pathname === '/' ? ' header-home' : ''}${overlayHeader ? ' header-overlay' : ''}${scrolled ? ' is-scrolled' : ''}${panel === 'search' ? ' search-open' : ''}`}>
      <div className="bar">
        <button className="mobile-menu-toggle" aria-label={panel === 'navigation' ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'} aria-expanded={panel === 'navigation'} aria-controls="mobile-navigation" onClick={() => setPanel(panel === 'navigation' ? null : 'navigation')}>
          {panel === 'navigation' ? <span aria-hidden="true">×</span> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>}
        </button>
        <Link className="logo" href="/" onClick={close} aria-label="XưởngPhim — trang chủ">
          <Brand />
        </Link>
        <nav className="desktop-navigation" aria-label="Điều hướng chính">
          {links.map(([href, label]) => (
            <Link key={href} href={href} onClick={close} className={pathname === href ? 'active' : ''} aria-current={pathname === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <button className="mobile-search-toggle" aria-label="Mở tìm kiếm" aria-expanded={panel === 'search'} aria-controls="header-search" onClick={() => setPanel('search')}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg></button>
        <SearchBox key={`${pathname}:${query}`} query={query} onClose={close} />
        <AccountButton open={panel === 'account'} onToggle={() => setPanel(panel === 'account' ? null : 'account')} onClose={close} />
      </div>
      {panel === 'navigation' && <div className="header-panel mobile-navigation-panel" id="mobile-navigation">
        <div className="panel-eyebrow">KHÁM PHÁ XƯỞNGPHIM</div>
        <nav aria-label="Điều hướng di động">
          {links.map(([href, label]) => <Link key={href} className="panel-link" href={href} onClick={close} aria-current={pathname === href ? 'page' : undefined}>{label}<span aria-hidden="true">›</span></Link>)}
        </nav>
      </div>}
    </header>
  );
}
