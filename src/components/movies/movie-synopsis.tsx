'use client';

import { useEffect, useId, useRef, useState } from 'react';

export function MovieSynopsis({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const paragraphRef = useRef<HTMLParagraphElement>(null);
  const id = useId();
  useEffect(() => {
    const paragraph = paragraphRef.current;
    if (!paragraph) return;
    let disposed = false;
    const measure = () => {
      if (disposed) return;
      const css = getComputedStyle(paragraph);
      const lines = Number(css.getPropertyValue('--synopsis-lines')) || 4;
      setCanExpand(paragraph.scrollHeight > parseFloat(css.lineHeight) * lines + 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(paragraph);
    measure();
    void document.fonts.ready.then(measure);
    return () => { disposed = true; observer.disconnect(); };
  }, [text]);
  return <section className="detail-synopsis"><h2>Nội dung phim</h2><p ref={paragraphRef} id={id} className={expanded ? 'is-expanded' : ''}>{text || 'Chưa có mô tả cho phim này.'}</p>
    {canExpand && <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn' : 'Xem thêm'} <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>}
  </section>;
}
