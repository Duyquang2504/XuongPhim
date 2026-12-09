'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { getSupabase } from '@/lib/supabase';

export type WatchProgress = {
  movie_slug: string; title: string; episode: number; server: number;
  episode_name: string; position: number; duration: number; completed: boolean;
};
export function formatTime(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
export function ContinueWatching() {
  const { user } = useAccount();
  const [result, setResult] = useState<{ owner: string; rows: WatchProgress[]; error: boolean } | null>(null);
  useEffect(() => {
    const client = getSupabase();
    if (!user || !client) return;
    let active = true;
    async function load() {
      try {
        const { data, error } = await client!.from('watch_progress').select('*').eq('user_id', user!.id)
          .eq('completed', false).order('updated_at', { ascending: false }).limit(20);
        if (active) setResult({ owner: user!.id, rows: data || [], error: !!error });
      } catch { if (active) setResult({ owner: user!.id, rows: [], error: true }); }
    }
    void load();
    window.addEventListener('focus', load);
    return () => { active = false; window.removeEventListener('focus', load); };
  }, [user]);
  if (!user) return null;
  const current = result?.owner === user.id ? result : null;
  return <section className="continue-section" aria-label="Tiếp tục xem">
    <div className="section-head"><h2>Tiếp tục xem</h2></div>
    {!current ? <p role="status">Đang tải lịch sử xem…</p> : current.error ? <p role="status">Chưa tải được lịch sử xem. Vui lòng tải lại trang.</p> : !current.rows.length ? <p className="subline">Phim bạn đang xem sẽ xuất hiện ở đây.</p> :
      <div className="continue-grid">{current.rows.map(row => <Link className="continue-card" key={row.movie_slug} href={`/xem/${row.movie_slug}/${row.episode}?server=${row.server}`}>
        <strong>{row.title}</strong><span>{row.episode_name}</span>
        <span>{row.position > 0 ? `Tiếp tục từ ${formatTime(row.position)}` : 'Mở lại tập đang xem'}</span>
        {row.duration > 0 && <progress value={row.position} max={row.duration} aria-label="Tiến độ xem" />}
      </Link>)}</div>}
  </section>;
}
