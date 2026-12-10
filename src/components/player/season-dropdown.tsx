'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';

type Part = { slug: string; title: string; season?: number; year?: string; episodes: number | null };
export function SeasonDropdown({ parts, currentSlug, watch = false }: { parts: Part[]; currentSlug: string; watch?: boolean }) {
  const id = useId();
  const menu = useRef<HTMLDetailsElement>(null);
  const [expanded, setExpanded] = useState(false);
  const current = parts.find(part => part.slug === currentSlug);
  useEffect(() => {
    const close = (event: PointerEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  const label = (part?: Part) => part?.season !== undefined ? `Phần ${part.season}` : 'Phần hiện tại';
  return <div className="season-picker">
    <span className="playback-control-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m12 3 9 4-9 4-9-4 9-4Zm-9 8 9 4 9-4M3 15l9 4 9-4" /></svg>Phần phim</span>
    <details ref={menu} className="season-menu" onToggle={event => setExpanded(event.currentTarget.open)} onKeyDown={event => {
      if (event.key === 'Escape' && menu.current) {
        event.preventDefault(); menu.current.open = false; menu.current.querySelector('summary')?.focus();
      }
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      if (menu.current) menu.current.open = true;
      const links = Array.from(menu.current?.querySelectorAll<HTMLAnchorElement>('.season-menu-option') || []);
      const index = links.indexOf(document.activeElement as HTMLAnchorElement);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : event.key === 'ArrowDown' ? (index + 1) % links.length : (index <= 0 ? links.length : index) - 1;
      links[next]?.focus();
    }}>
      <summary role="button" aria-label="Chọn phần phim" aria-expanded={expanded} aria-controls={id}>
        <span className="season-trigger-text"><strong>{label(current)}</strong><small>{[current?.year, current?.episodes ? `${current.episodes} tập` : 'Đang cập nhật'].filter(Boolean).join(' · ')}</small></span>
        <svg className="season-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m7 10 5 5 5-5" /></svg>
      </summary>
      <div className="season-menu-panel" id={id}>
        <div className="season-menu-heading">Các phần phim <span>{parts.length}</span></div>
        <ul>{parts.map(part => <li key={part.slug}><Link className={`season-menu-option${part.slug === currentSlug ? ' is-current' : ''}`} aria-current={part.slug === currentSlug ? 'page' : undefined} href={watch ? `/xem/${encodeURIComponent(part.slug)}/0?server=0` : `/phim/${encodeURIComponent(part.slug)}`} scroll={false} onClick={() => { if (menu.current) menu.current.open = false; }}>
          <span className="season-option-number" aria-hidden="true">{part.season !== undefined ? String(part.season).padStart(2, '0') : '—'}</span>
          <span className="season-option-text"><span className="season-option-heading"><strong>{label(part)}</strong><small>{[part.year, part.episodes ? `${part.episodes} tập` : 'Đang cập nhật số tập'].filter(Boolean).join(' · ')}</small></span><small>{part.title}</small></span>
          {part.slug === currentSlug && <span className="season-check" aria-label="Đang chọn">✓</span>}
        </Link></li>)}</ul>
      </div>
    </details>
  </div>;
}
