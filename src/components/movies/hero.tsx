'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Movie } from '@/types/movie';
import { MovieImage } from './movie-image';
import { HeroBackdrop } from './hero-backdrop';
import { groupMovieSeries } from '@/lib/movie-series.mjs';
export function Hero({ movies }: { movies: Movie[] }) {
  const slides = groupMovieSeries(movies).slice(0, 18);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const touchStart = useRef<{ x:number; y:number } | null>(null);
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const page = Math.floor(index / 6);
  const pageCount = Math.ceil(slides.length / 6);
  const movie = slides[index];
  useEffect(() => {
    if (slides.length < 2 || hovered || focused) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobile = window.matchMedia('(max-width:760px)');
    if (index >= slides.length - 1 && !mobile.matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !motion.matches) setIndex(value => mobile.matches ? (value + 1) % slides.length : Math.min(value + 1, slides.length - 1));
    }, 7000);
    return () => window.clearInterval(timer);
  }, [slides.length, index, hovered, focused]);
  useEffect(() => {
    const track = thumbnailsRef.current;
    if (!track) return;
    const align = (smooth: boolean) => track.scrollTo({ left: page * track.clientWidth, behavior: smooth && !window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
    const frame = requestAnimationFrame(() => align(true));
    let width = track.clientWidth;
    const observer = new ResizeObserver(() => {
      if (track.clientWidth !== width) { width = track.clientWidth; align(false); }
    });
    observer.observe(track);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); };
  }, [page]);
  if (!movie) return null;
  const slug = encodeURIComponent(movie.slug);
  const collectionHref = movie.series ? `/phim/${slug}` : '';
  const title = movie.series?.title || movie.title;
  const originalTitle = movie.series?.originalTitle || movie.originalTitle;
  const change = (step: number) => setIndex(value => window.matchMedia('(max-width:760px)').matches ? (value + step + slides.length) % slides.length : Math.max(0, Math.min(value + step, slides.length - 1)));
  return (
    <section className="hero hero-carousel" aria-label="Phim mới cập nhật" aria-roledescription="trình chiếu"
      onPointerEnter={event => { if (event.pointerType !== 'touch') setHovered(true); }} onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setFocused(false); }}
      onTouchStart={event => { touchStart.current = (event.target as HTMLElement).closest('.hero-thumbnails, .hero-mobile-pagination') ? null : { x:event.touches[0].clientX, y:event.touches[0].clientY }; }} onTouchCancel={() => { touchStart.current = null; }} onTouchEnd={event => {
        if (touchStart.current !== null) {
          const distance = event.changedTouches[0].clientX - touchStart.current.x;
          const vertical = event.changedTouches[0].clientY - touchStart.current.y;
          if (Math.abs(distance) > 60 && Math.abs(distance) > Math.abs(vertical) * 1.2) change(distance < 0 ? 1 : -1);
        }
        touchStart.current = null;
      }}>
      {slides.map((slide, slideIndex) => <div key={slide.slug} className={`hero-slide${slideIndex === index ? ' is-active' : ''}`} aria-hidden="true">
        <HeroBackdrop backdrop={slide.backdropUrl} poster={slide.posterUrl} enabled={Math.abs(slideIndex - index) <= 1} priority={slideIndex === 0} />
      </div>)}
      <div className="hero-content">
        <div className="hero-mobile-posters" role="group" aria-label="Poster phim nổi bật" onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault(); change(event.key === 'ArrowRight' ? 1 : -1);
          const posters = event.currentTarget;
          requestAnimationFrame(() => posters.querySelector<HTMLButtonElement>('.is-active')?.focus());
        }}>
          {slides.map((slide, slideIndex) => {
            const distance = (slideIndex - index + slides.length) % slides.length;
            const offset = distance > slides.length / 2 ? distance - slides.length : distance;
            const nearby = Math.abs(offset) <= 1;
            return <button type="button" key={slide.slug} className={`hero-mobile-poster${offset === 0 ? ' is-active' : ''}`} style={{
              '--poster-offset':offset,
              '--poster-scale':offset === 0 ? 1 : .76,
              '--poster-y':offset === 0 ? '0px' : '22px',
              '--poster-z':offset === 0 ? '24px' : '-60px',
              '--poster-turn':offset === 0 ? '0deg' : '34deg',
              zIndex:offset === 0 ? 3 : nearby ? 2 : 1,
              opacity:nearby ? offset === 0 ? 1 : .55 : 0,
            } as CSSProperties}
              aria-label={`Chọn poster ${slide.title}`} aria-pressed={offset === 0} aria-hidden={!nearby} tabIndex={nearby ? 0 : -1} onClick={() => setIndex(slideIndex)}>
              <MovieImage src={slide.posterUrl || slide.backdropUrl} alt={slide.title} priority={nearby} />
            </button>;
          })}
        </div>
        <div className="hero-copy">
        <div className="eyebrow">Mới cập nhật · Tuyển chọn hôm nay</div>
        <h1 key={`title-${slug}`}>{title}</h1>
        {originalTitle && <div key={`original-${slug}`} className="hero-original-title">{originalTitle}</div>}
        <div key={`meta-${slug}`} className="hero-meta">
          <span className="hero-rating" title={movie.tmdbScore ? 'Điểm TMDB từ nguồn phim' : 'Nguồn phim chưa cung cấp điểm TMDB'}><span>TMDB</span><strong>{movie.tmdbScore ? movie.tmdbScore.toFixed(1) : '—'}</strong></span>
          {movie.quality && <span className="hero-quality">{movie.quality}</span>}
          {movie.year && <span className="hero-info-chip">{movie.year}</span>}
          {movie.duration && <span className="hero-info-chip">{movie.duration}</span>}
          {movie.language && <span className="hero-info-chip">{movie.language}</span>}
          {movie.currentEpisode && <span className="badge">{movie.currentEpisode}</span>}
        </div>
        {movie.categories.length > 0 && <div className="hero-genres">{movie.categories.slice(0, 3).join(' / ')}</div>}
        <p key={`description-${slug}`}>{movie.description || 'Một câu chuyện mới đang chờ bạn. Khám phá thông tin và chọn tập phim để bắt đầu.'}</p>
        </div>
        <div className="actions">
          <Link className="btn primary hero-play" href={collectionHref || `/xem/${slug}/0`}><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 4.6c0-.8.9-1.3 1.6-.9l11 7.4a1 1 0 0 1 0 1.8l-11 7.4c-.7.4-1.6-.1-1.6-.9V4.6Z" /></svg>Xem ngay</Link>
          <Link className="btn hero-details" href={collectionHref || `/phim/${slug}`}><span aria-hidden="true">ⓘ</span>Chi tiết phim</Link>
          <a className="hero-scroll" href="#home-content" onClick={event => {
            const target = document.getElementById('home-content');
            if (!target) return;
            event.preventDefault();
            const headerHeight = document.querySelector('header')?.getBoundingClientRect().height || 0;
            window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY - headerHeight - 16, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
          }}>Khám phá thêm <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v16m-6-6 6 6 6-6" /></svg></a>
        </div>
        {slides.length > 1 && <div className="hero-thumbnail-slider">
          <div className="hero-thumbnails" ref={thumbnailsRef} aria-label="Chọn phim trên banner">
          {Array.from({ length: pageCount }, (_, group) => <div className="hero-thumbnail-page" key={group} aria-hidden={group !== page} inert={group !== page}>
          {slides.slice(group * 6, group * 6 + 6).map((slide, offset) => {
            const slideIndex = group * 6 + offset;
            return <button key={slide.slug} className={`hero-thumbnail${slideIndex === index ? ' is-active' : ''}`} aria-label={`Hiển thị phim ${slideIndex + 1}: ${slide.title}`} aria-pressed={slideIndex === index} onClick={() => setIndex(slideIndex)}>
            <MovieImage src={slide.backdropUrl || slide.posterUrl} alt="" />
            <span className="hero-thumb-number">{String(slideIndex + 1).padStart(2, '0')}</span>
            <span className="hero-thumb-title">{slide.title}</span>
          </button>; })}
          </div>)}
          </div>
          {pageCount > 1 && <div className="hero-thumbnail-arrows">
            <button aria-label="Nhóm phim banner trước" disabled={page === 0} onClick={() => setIndex((page - 1) * 6)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg></button>
            <button aria-label="Nhóm phim banner tiếp theo" disabled={page >= pageCount - 1} onClick={() => setIndex((page + 1) * 6)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg></button>
          </div>}
        </div>}
        {slides.length > 1 && <div className="hero-mobile-pagination" role="group" aria-label="Chọn slide banner">
          {slides.map((slide, slideIndex) => <button type="button" key={slide.slug} aria-label={`Đến phim ${slideIndex + 1}: ${slide.title}`} aria-pressed={slideIndex === index} onClick={() => setIndex(slideIndex)}><span /></button>)}
        </div>}
      </div>
    </section>
  );
}
