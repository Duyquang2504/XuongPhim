'use client';

import { useEffect, useRef, useState } from 'react';
import { MovieImage } from './movie-image';

// Compare pixels remaining after object-fit:cover, rather than total file size.
export function HeroBackdrop({ backdrop, poster, enabled, priority }: {
  backdrop: string; poster: string; enabled: boolean; priority: boolean;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState({ backdrop: '', poster: '', src: '' });
  useEffect(() => {
    if (!enabled || !container.current) return;
    let disposed = false;
    const candidates = [...new Set([backdrop, poster].filter(Boolean))].map(src => {
      const image = new Image();
      image.referrerPolicy = 'no-referrer';
      image.decoding = 'async';
      return { src, image };
    });
    const choose = () => {
      if (disposed || !container.current) return;
      const { width, height } = container.current.getBoundingClientRect();
      if (!width || !height) return;
      let best = candidates.find(candidate => candidate.src === backdrop && candidate.image.naturalWidth);
      const resolution = (image: HTMLImageElement) => Math.min(image.naturalWidth / width, image.naturalHeight / height);
      for (const candidate of candidates) {
        if (!candidate.image.naturalWidth) continue;
        // Preserve the landscape composition unless another source is substantially sharper.
        if (!best || resolution(candidate.image) > resolution(best.image) * 1.35) best = candidate;
      }
      if (best) setSelection({ backdrop, poster, src: best.src });
    };
    const observer = new ResizeObserver(choose);
    observer.observe(container.current);
    for (const { src, image } of candidates) {
      image.onload = choose;
      image.onerror = choose;
      image.src = src;
    }
    return () => {
      disposed = true;
      observer.disconnect();
      for (const { image } of candidates) { image.onload = null; image.onerror = null; }
    };
  }, [backdrop, poster, enabled]);
  const src = selection.backdrop === backdrop && selection.poster === poster ? selection.src : '';
  return <div className="hero-backdrop" ref={container}>
    {enabled && <MovieImage className="hero-back" src={src || backdrop || poster} alt="" priority={priority} />}
  </div>;
}
