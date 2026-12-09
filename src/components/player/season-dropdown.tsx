'use client';

import { useId, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export function SeasonDropdown({ parts, currentSlug, watch = false }: { parts: { slug: string; label: string }[]; currentSlug: string; watch?: boolean }) {
  const id = useId();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return <div className="season-picker" aria-busy={pending}>
    <label htmlFor={id}>Phần phim</label>
    <select id={id} value={currentSlug} disabled={pending} onChange={event => {
      const slug = event.target.value;
      if (!parts.some(part => part.slug === slug) || slug === currentSlug) return;
      startTransition(() => router.push(watch ? `/xem/${encodeURIComponent(slug)}/0?server=0` : `/phim/${encodeURIComponent(slug)}`, { scroll: false }));
    }}>
      {parts.map(part => <option key={part.slug} value={part.slug}>{part.label}</option>)}
    </select>
    {pending && <p role="status">Đang tải phần phim…</p>}
  </div>;
}
