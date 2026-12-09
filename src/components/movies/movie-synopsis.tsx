'use client';

import { useId, useState } from 'react';

export function MovieSynopsis({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return <section className="detail-synopsis"><h2>Nội dung phim</h2><p id={id} className={expanded || text.length <= 280 ? 'is-expanded' : ''}>{text || 'Chưa có mô tả cho phim này.'}</p>
    {text.length > 280 && <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(!expanded)}>{expanded ? 'Thu gọn' : 'Đọc thêm'} <span aria-hidden="true">{expanded ? '−' : '+'}</span></button>}
  </section>;
}
