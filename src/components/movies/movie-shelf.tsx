'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { Movie } from '@/types/movie';
import { MovieCard } from './movie-card';
import { cinemaTicketPath } from '@/lib/card-shapes';
import { groupMovieSeries } from '@/lib/movie-series.mjs';

const shelfTones: Record<string, string> = {
  'phim-moi-cap-nhat': 'sunrise', 'phim-bo': 'violet', 'phim-le': 'ocean',
  'hoat-hinh': 'rose', 'tv-shows': 'mint', 'phim-chieu-rap': 'gold',
  'anime': 'violet',
  'bom-tan-au-my': 'gold',
};
const tones = ['sunrise', 'violet', 'ocean', 'rose', 'mint', 'gold'];

export function MovieShelf({ title, href, movies, emptyMessage = 'Chưa có phim trong danh mục này.', variant = 'default' }: { title: string; href: string; movies: Movie[]; emptyMessage?: string; variant?: 'default' | 'anime' | 'cinema' }) {
  const items = groupMovieSeries(movies).slice(0, variant === 'default' ? 15 : 20);
  const id = useId();
  const slug = href.split('/').at(-1) || '';
  const tone = shelfTones[slug] || tones[Array.from(slug).reduce((sum, character) => sum + character.charCodeAt(0), 0) % tones.length];
  const trackRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const update = () => setEdges({ start: track.scrollLeft <= 2, end: track.scrollLeft + track.clientWidth >= track.scrollWidth - 2 });
    const observer = new ResizeObserver(update);
    observer.observe(track);
    track.addEventListener('scroll', update, { passive: true });
    return () => { observer.disconnect(); track.removeEventListener('scroll', update); };
  }, [items.length]);
  function move(direction: number) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }
  return <section className={`movie-shelf${variant === 'anime' ? ' anime-shelf' : variant === 'cinema' ? ' cinema-shelf' : ''}`} data-tone={tone} aria-labelledby={`${id}-title`}
    style={variant === 'anime' ? { '--anime-clip-left': `url("#${id}-anime-left")`, '--anime-clip-right': `url("#${id}-anime-right")` } as CSSProperties : variant === 'cinema' ? { '--cinema-clip': `url("#${id}-cinema")` } as CSSProperties : undefined}>
    {variant === 'cinema' && <svg width="0" height="0" className="anime-card-masks" aria-hidden="true" focusable="false"><defs><clipPath id={`${id}-cinema`} clipPathUnits="objectBoundingBox"><path d={cinemaTicketPath} /></clipPath></defs></svg>}
    {variant === 'anime' && <svg width="0" height="0" className="anime-card-masks" aria-hidden="true" focusable="false"><defs>
      <clipPath id={`${id}-anime-left`} clipPathUnits="objectBoundingBox"><path d="M .05 .005 Q 0 0 0 .04 V .96 Q 0 1 .05 1 H .95 Q 1 1 1 .96 V .13 Q 1 .094 .95 .09 Z" /></clipPath>
      <clipPath id={`${id}-anime-right`} clipPathUnits="objectBoundingBox"><path d="M .05 .09 Q 0 .094 0 .13 V .96 Q 0 1 .05 1 H .95 Q 1 1 1 .96 V .04 Q 1 0 .95 .005 Z" /></clipPath>
    </defs></svg>}
    <div className="shelf-heading">
      <h2 id={`${id}-title`}>{title}</h2>
      <Link className="shelf-all" href={href}>Xem tất cả <span aria-hidden="true">↗</span></Link>
    </div>
    {items.length ? <div className="shelf-slider">
      <div className="shelf-track" ref={trackRef} id={`${id}-track`} role="group" aria-label={`Danh sách ${title}`} tabIndex={0}>
        {items.map(movie => <div className="shelf-slide" key={movie.slug}><MovieCard movie={movie} variant={variant} /></div>)}
      </div>
      <div className="shelf-controls" role="group" aria-label={`Điều khiển ${title}`}>
        <button aria-label={`Phim trước trong ${title}`} aria-controls={`${id}-track`} disabled={edges.start} onClick={() => move(-1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
        <button aria-label={`Phim tiếp theo trong ${title}`} aria-controls={`${id}-track`} disabled={edges.end} onClick={() => move(1)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg></button>
      </div>
    </div> : <p className="muted shelf-empty">{emptyMessage} <Link href={href}>Mở danh sách</Link></p>}
  </section>;
}
