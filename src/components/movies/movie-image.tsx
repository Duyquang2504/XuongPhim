"use client";
import { useState } from 'react';
export function MovieImage({ src, alt, className = '', priority = false }: { src: string; alt: string; className?: string; priority?: boolean }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <span className={className === 'hero-back' ? '' : 'no-image'} aria-label={alt}>{className === 'hero-back' ? '' : '▶'}</span>;
  return <img src={src} alt={alt} className={className} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} />;
}
