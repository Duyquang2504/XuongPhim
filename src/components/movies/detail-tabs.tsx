'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Movie } from '@/types/movie';
import { MovieImage } from './movie-image';

const tabs = [{ id: 'episodes', label: 'Tập phim' }, { id: 'cast', label: 'Diễn viên' }, { id: 'gallery', label: 'Gallery' }] as const;
export function DetailTabs({ movie, episodes }: { movie: Movie; episodes: ReactNode }) {
  const id = useId();
  const [active, setActive] = useState(0);
  const [photo, setPhoto] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cast = movie.castMembers?.length ? movie.castMembers : movie.cast.split(',').map(name => ({ name: name.trim(), character: '', photoUrl: '' })).filter(person => person.name);
  const gallery = [...new Map([
    { url: movie.backdropUrl, label: 'Ảnh nền' }, { url: movie.posterUrl, label: 'Poster' }, ...(movie.gallery || []),
  ].filter(item => item.url).map(item => [item.url, item])).values()];
  useEffect(() => {
    const dialog = dialogRef.current;
    if (photo !== null && dialog && !dialog.open) dialog.showModal();
  }, [photo]);
  return <div className="detail-tabs">
    <div className="detail-tab-list" role="tablist" aria-label="Nội dung phim">
      {tabs.map((tab, index) => <button key={tab.id} ref={element => { tabRefs.current[index] = element; }} type="button" role="tab" id={`${id}-${tab.id}-tab`} aria-controls={`${id}-${tab.id}-panel`} aria-selected={active === index} tabIndex={active === index ? 0 : -1} onClick={() => setActive(index)} onKeyDown={event => {
        const next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index + tabs.length - 1) % tabs.length : event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : null;
        if (next === null) return;
        event.preventDefault(); setActive(next); tabRefs.current[next]?.focus();
      }}>{tab.label}{index === 1 && cast.length > 0 && <span>{cast.length}</span>}{index === 2 && gallery.length > 0 && <span>{gallery.length}</span>}</button>)}
    </div>
    <section className="detail-tab-panel" id={`${id}-episodes-panel`} role="tabpanel" aria-labelledby={`${id}-episodes-tab`} hidden={active !== 0}>{episodes}</section>
    <section className="detail-tab-panel" id={`${id}-cast-panel`} role="tabpanel" aria-labelledby={`${id}-cast-tab`} hidden={active !== 1}>
      <div className="detail-panel-heading"><h2>Diễn viên</h2><p>Những gương mặt trong câu chuyện</p></div>
      {cast.length ? <div className="detail-cast-grid">{cast.map((person, index) => <article className="detail-person" key={`${person.name}-${index}`}>
        <div className="detail-person-portrait">{person.photoUrl ? <MovieImage src={person.photoUrl} alt={person.name} /> : <span aria-hidden="true">{person.name.split(/\s+/).filter(Boolean).slice(0, 2).map(word => word[0]).join('').toUpperCase()}</span>}</div>
        <h3>{person.name}</h3><p>{person.character || 'Diễn viên'}</p>
      </article>)}</div> : <p className="detail-empty">Chưa có thông tin diễn viên cho phim này.</p>}
    </section>
    <section className="detail-tab-panel" id={`${id}-gallery-panel`} role="tabpanel" aria-labelledby={`${id}-gallery-tab`} hidden={active !== 2}>
      <div className="detail-panel-heading"><h2>Thế giới qua từng khung hình</h2><p>Bấm vào ảnh để xem kích thước lớn</p></div>
      {gallery.length ? <div className="detail-gallery-grid">{gallery.map((item, index) => <button key={item.url} className="detail-gallery-photo" aria-label={`Xem ${item.label}`} onClick={() => setPhoto(index)}><MovieImage src={item.url} alt={`${item.label} — ${movie.title}`} /><span>{item.label}<span aria-hidden="true">↗</span></span></button>)}</div> : <p className="detail-empty">Chưa có ảnh cho phim này.</p>}
    </section>
    <dialog ref={dialogRef} className="detail-lightbox" aria-label="Ảnh phim" onClose={() => setPhoto(null)} onClick={event => { if (event.target === event.currentTarget) dialogRef.current?.close(); }}>
      <div className="detail-lightbox-top"><span>{photo !== null && gallery[photo]?.label}</span><button type="button" aria-label="Đóng ảnh" onClick={() => dialogRef.current?.close()}>×</button></div>
      {photo !== null && gallery[photo] && <MovieImage src={gallery[photo].url} alt={`${gallery[photo].label} — ${movie.title}`} className="detail-lightbox-image" priority />}
      {gallery.length > 1 && <div className="detail-lightbox-controls"><button type="button" aria-label="Ảnh trước" onClick={() => setPhoto(value => value === null ? 0 : (value + gallery.length - 1) % gallery.length)}>‹</button><span>{photo !== null ? photo + 1 : 0} / {gallery.length}</span><button type="button" aria-label="Ảnh tiếp theo" onClick={() => setPhoto(value => value === null ? 0 : (value + 1) % gallery.length)}>›</button></div>}
    </dialog>
  </div>;
}
