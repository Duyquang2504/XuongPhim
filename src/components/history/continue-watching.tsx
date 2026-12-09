'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { getSupabase } from '@/lib/supabase';
import { MovieImage } from '@/components/movies/movie-image';
import { normalizeDetail } from '@/lib/movie-data.mjs';

export type WatchProgress = {
  movie_slug: string; title: string; episode: number; server: number;
  episode_name: string; position: number; duration: number; completed: boolean;
};
function ContinueCard({ row, onRemove }: { row: WatchProgress; onRemove: (slug: string) => Promise<void> }) {
  const [poster, setPoster] = useState<{ slug: string; url: string } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState('');
  async function remove() {
    setRemoving(true);
    setRemoveError('');
    try { await onRemove(row.movie_slug); }
    catch { setRemoveError('Chưa xóa được phim. Vui lòng thử lại.'); setRemoving(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    async function loadPoster() {
      try {
        const response = await fetch(`/api/phim/${encodeURIComponent(row.movie_slug)}`, { signal: controller.signal });
        if (!response.ok) return;
        const movie = normalizeDetail(await response.json(), row.movie_slug);
        if (!controller.signal.aborted && movie) setPoster({ slug: row.movie_slug, url: movie.posterUrl || movie.backdropUrl });
      } catch { /* Keep the movie card and saved progress available if artwork cannot load. */ }
    }
    void loadPoster();
    return () => controller.abort();
  }, [row.movie_slug]);
  return <article className="card continue-card">
    <Link className="continue-link" href={`/xem/${row.movie_slug}/${row.episode}?server=${row.server}`}>
      <span className="poster">
        <MovieImage src={poster?.slug === row.movie_slug ? poster.url : ''} alt={row.title} />
        <span className="quality">Đang xem</span>
        <span className="episode">{row.episode_name}</span>
      </span>
      <h3 title={row.title}>{row.title}</h3>
    </Link>
    <button className="continue-remove" aria-label={`Xóa ${row.title} khỏi tiếp tục xem`} title="Xóa khỏi danh sách" aria-busy={removing} disabled={removing} onClick={() => void remove()}><span aria-hidden="true">{removing ? '…' : '×'}</span></button>
    {removeError && <p className="continue-remove-error" role="alert">{removeError}</p>}
  </article>;
}
export function ContinueWatching() {
  const { user } = useAccount();
  const [result, setResult] = useState<{ owner: string; rows: WatchProgress[]; error: boolean } | null>(null);
  const revision = useRef(0);
  useEffect(() => {
    const client = getSupabase();
    if (!user || !client) return;
    let active = true;
    async function load() {
      const version = revision.current;
      try {
        const { data, error } = await client!.from('watch_progress').select('*').eq('user_id', user!.id)
          .eq('completed', false).order('updated_at', { ascending: false }).limit(20);
        if (active && version === revision.current) setResult({ owner: user!.id, rows: data || [], error: !!error });
      } catch { if (active && version === revision.current) setResult({ owner: user!.id, rows: [], error: true }); }
    }
    void load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [user]);
  if (!user) return null;
  const current = result?.owner === user.id ? result : null;
  async function removeMovie(slug: string) {
    const client = getSupabase();
    if (!client || !user) throw new Error('Missing account');
    const { data, error } = await client.from('watch_progress').delete().eq('user_id', user.id).eq('movie_slug', slug).select('movie_slug');
    if (error || !data?.length) throw new Error('Could not delete progress');
    revision.current++;
    setResult(previous => previous?.owner === user.id ? { ...previous, rows: previous.rows.filter(row => row.movie_slug !== slug) } : previous);
  }
  return <section className="continue-section" aria-label="Tiếp tục xem">
    <div className="section-head"><h2>Tiếp tục xem</h2></div>
    {!current ? <p role="status">Đang tải lịch sử xem…</p> : current.error ? <p role="status">Chưa tải được lịch sử xem. Vui lòng tải lại trang.</p> : !current.rows.length ? <p className="subline">Phim bạn đang xem sẽ xuất hiện ở đây.</p> :
      <div className="grid continue-grid">{current.rows.map(row => <ContinueCard key={`${user.id}:${row.movie_slug}`} row={row} onRemove={removeMovie} />)}</div>}
  </section>;
}
