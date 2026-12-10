'use client';

import Form from 'next/form';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MovieImage } from '@/components/movies/movie-image';

type Result = { slug: string; title: string; originalTitle: string; posterUrl: string; year?: string };
export function SearchBox({ query, onClose }: { query: string; onClose: () => void }) {
  const [value, setValue] = useState(query);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ keyword: string; items: Result[]; partial?: boolean; error?: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const keyword = value.trim();
  useEffect(() => {
    if (!open || keyword.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/search?q=${encodeURIComponent(keyword)}`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (!controller.signal.aborted) setResult({ keyword, items: data.items, partial: data.partial });
      } catch (error) {
        if (!controller.signal.aborted) setResult({ keyword, items: [], error: error instanceof Error ? error.message : 'Chưa tải được kết quả.' });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [keyword, open]);
  useEffect(() => {
    const outside = (event: PointerEvent) => { if (!formRef.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  const shown = open && keyword.length >= 2;
  const current = result?.keyword === keyword ? result : null;
  const close = () => { setOpen(false); onClose(); };
  return <Form ref={formRef} id="header-search" className="search search-with-results" action="/tim-kiem" onSubmit={close} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === 'Escape') { formRef.current?.querySelector('input')?.focus(); setOpen(false); }
    if (event.key === 'ArrowDown' && event.target instanceof HTMLInputElement && shown) {
      event.preventDefault(); formRef.current?.querySelector<HTMLAnchorElement>('.quick-search a')?.focus();
    }
  }}>
    <button className="search-close" type="button" aria-label="Đóng tìm kiếm" onClick={close}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
    <input value={value} onChange={event => { setValue(event.target.value); setOpen(true); }} onFocus={() => setOpen(true)} name="q" type="search" placeholder="Tìm bộ phim của bạn…" aria-label="Tìm kiếm phim" aria-controls={shown ? 'quick-search-results' : undefined} autoComplete="off" maxLength={150} required />
    <button aria-label="Tìm kiếm"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg></button>
    {shown && <div id="quick-search-results" className="quick-search" role="region" aria-label="Kết quả tìm kiếm nhanh">
      <div className="quick-search-heading">Kết quả nhanh <span>KKPhim + NguồnC</span></div>
      {!current ? <p role="status">Đang tìm phim…</p> : current.error ? <p role="status">{current.error}</p> : <>
        {!current.items.length && <p role="status">Chưa tìm thấy phim phù hợp.</p>}
        {current.items.length > 0 && <ul>{current.items.map(movie => <li key={movie.slug}><Link href={`/phim/${encodeURIComponent(movie.slug)}`} prefetch={false} onClick={close}>
          <MovieImage src={movie.posterUrl} alt="" />
          <span><strong>{movie.title}</strong><small>{[movie.originalTitle, movie.year].filter(Boolean).join(' · ')}</small></span>
          <span aria-hidden="true">›</span>
        </Link></li>)}</ul>}
        {current.partial && <p className="quick-search-note" role="status">Một nguồn đang gián đoạn; hiển thị kết quả còn lại.</p>}
      </>}
      <Link className="quick-search-all" href={`/tim-kiem?q=${encodeURIComponent(keyword)}`} onClick={close}>Xem tất cả kết quả <span aria-hidden="true">→</span></Link>
    </div>}
  </Form>;
}
