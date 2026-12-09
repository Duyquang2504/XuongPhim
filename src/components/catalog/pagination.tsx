'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState, type FormEvent } from 'react';

type Props = { page: number; totalPages: number | null; hasItems: boolean; pathname: string; query?: Record<string, string> };

export function Pagination({ page, totalPages, hasItems, pathname, query = {} }: Props) {
  const router = useRouter();
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [jump, setJump] = useState(String(page));
  const [error, setError] = useState('');
  const last = totalPages ? Math.min(totalPages, 10000) : null;
  const limit = last ?? 10000;
  const href = (number: number) => `${pathname}?${new URLSearchParams({ ...query, page:String(number) })}`;
  const next = page < limit && (last ? page < last : hasItems);
  let items: (number | string)[];
  if (!last) {
    items = [...(page > 1 ? [page - 1] : []), page, ...(next ? [page + 1] : []), ...(page < limit - 1 ? ['end-gap'] : [])];
  } else if (last <= 5) items = Array.from({ length:last }, (_, index) => index + 1);
  else {
    const visible = new Set([1, last, page - 1, page, page + 1]);
    if (page <= 2) visible.add(3);
    if (page >= last - 1) visible.add(last - 2);
    const numbers = [...visible].filter(number => number >= 1 && number <= last).sort((a, b) => a - b);
    items = [];
    numbers.forEach((number, index) => {
      const previous = numbers[index - 1];
      if (index && number - previous === 2) items.push(previous + 1);
      else if (index && number - previous > 2) items.push(`gap-${number}`);
      items.push(number);
    });
  }

  function openJump() {
    setJump(String(page)); setError('');
    dialogRef.current?.showModal();
    requestAnimationFrame(() => inputRef.current?.select());
  }
  function scrollToTop() {
    window.scrollTo({ top:0, behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  function goToPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const number = Number(jump);
    if (!/^\d+$/.test(jump) || !Number.isSafeInteger(number) || number < 1 || number > limit) {
      setError(`Nhập số nguyên từ 1 đến ${limit}.`);
      inputRef.current?.focus();
      return;
    }
    dialogRef.current?.close();
    router.push(href(number), { scroll:false });
    scrollToTop();
  }

  return <nav className="pager" aria-label="Phân trang">
    {page > 1 ? <Link className="btn" href={href(page - 1)} scroll={false} onNavigate={scrollToTop} aria-label="Trang trước" rel="prev">{'<'}</Link> : <button type="button" className="btn" aria-label="Trang trước" disabled>{'<'}</button>}
    {items.map(item => typeof item === 'number'
      ? <Link key={item} className="btn page-number" href={href(item)} scroll={false} onNavigate={scrollToTop} aria-label={`Trang ${item}`} aria-current={item === page ? 'page' : undefined}>{item}</Link>
      : <button key={item} type="button" className="btn page-gap" aria-label="Nhập số trang" aria-haspopup="dialog" onClick={openJump}>…</button>)}
    {next ? <Link className="btn" href={href(page + 1)} scroll={false} onNavigate={scrollToTop} aria-label="Trang sau" rel="next">{'>'}</Link> : <button type="button" className="btn" aria-label="Trang sau" disabled>{'>'}</button>}
    <span className="sr-only">Trang {page}{last ? ` / ${last}` : ''}</span>
    <dialog className="page-jump-dialog" ref={dialogRef} aria-labelledby={`${id}-title`} onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
      <div className="page-jump-heading"><h2 id={`${id}-title`}>Đi đến trang</h2><button type="button" className="btn" aria-label="Đóng hộp chọn trang" onClick={() => dialogRef.current?.close()}>×</button></div>
      <p id={`${id}-help`}>Nhập số trang từ 1 đến {limit}.</p>
      <form onSubmit={goToPage} noValidate>
        <label htmlFor={`${id}-input`}>Số trang</label>
        <input id={`${id}-input`} ref={inputRef} type="number" inputMode="numeric" min={1} max={limit} step={1} required value={jump} onChange={event => { setJump(event.target.value); setError(''); }} aria-invalid={Boolean(error)} aria-describedby={`${id}-help${error ? ` ${id}-error` : ''}`} />
        {error && <p id={`${id}-error`} className="page-jump-error" role="alert">{error}</p>}
        <button type="submit" className="btn primary">Đi đến</button>
      </form>
    </dialog>
  </nav>;
}
