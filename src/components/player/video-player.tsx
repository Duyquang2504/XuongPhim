'use client';
import { useEffect, useRef, useState } from 'react';
import { useAccount } from '@/components/account/account-provider';
import { getSupabase } from '@/lib/supabase';
import type { WatchProgress } from '@/components/history/continue-watching';

type Props = { url: string; hlsUrl?: string; title: string; progress: Omit<WatchProgress, 'position' | 'duration' | 'completed'> };
export function VideoPlayer(props: Props) {
  const { user, ready } = useAccount();
  if (!ready) return <div className="player"><p role="status">Đang chuẩn bị trình phát…</p></div>;
  return <Player key={`${user?.id || 'guest'}:${props.progress.movie_slug}:${props.progress.server}:${props.progress.episode}`} {...props} userId={user?.id} />;
}
function Player({ url, hlsUrl, title, progress, userId }: Props & { userId?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [fallback, setFallback] = useState(!hlsUrl);
  const [message, setMessage] = useState('');
  const details = useRef(progress);
  useEffect(() => {
    const video = videoRef.current;
    if (fallback || !video || !hlsUrl) return;
    let active = true;
    let destroy = () => {};
    let restored = false;
    let played = false;
    let lastSaved = 0;
    let queue = Promise.resolve();
    const client = getSupabase();
    const record = details.current;
    const save = (force = false) => {
      if (!userId || !client || !restored || !played || !Number.isFinite(video.currentTime)) return;
      if (!force && Date.now() - lastSaved < 15000) return;
      lastSaved = Date.now();
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const position = video.currentTime;
      const row = { ...record, user_id: userId, position, duration,
        completed: video.ended || (duration > 0 && position / duration >= 0.95), updated_at: new Date().toISOString() };
      queue = queue.then(async () => {
        const { error } = await client.from('watch_progress').upsert(row, { onConflict: 'user_id,movie_slug' });
        if (active) setMessage(error ? 'Chưa lưu được tiến độ. Vui lòng kiểm tra kết nối.' : '');
      }).catch(() => { if (active) setMessage('Chưa lưu được tiến độ. Vui lòng kiểm tra kết nối.'); });
    };
    const onPlay = () => { played = true; save(); };
    const onTime = () => save();
    const onPause = () => save(true);
    const onVisibility = () => { if (document.visibilityState === 'hidden') save(true); };
    let resume = 0;
    const onMetadata = () => {
      if (resume > 0 && Number.isFinite(video.duration)) video.currentTime = Math.min(resume, Math.max(0, video.duration - 1));
      restored = true;
    };
    async function start() {
      if (client && userId) {
        try {
          const { data, error } = await client.from('watch_progress').select('episode,server,position,completed')
            .eq('user_id', userId).eq('movie_slug', record.movie_slug).maybeSingle();
          if (!active) return;
          if (error) setMessage('Chưa tải được vị trí đã lưu.');
          if (data && !data.completed && data.episode === record.episode && data.server === record.server) resume = data.position;
        } catch { if (active) setMessage('Chưa tải được vị trí đã lưu.'); }
      }
      if (!active) return;
      video!.addEventListener('loadedmetadata', onMetadata, { once: true });
      video!.addEventListener('play', onPlay);
      video!.addEventListener('timeupdate', onTime);
      video!.addEventListener('pause', onPause);
      video!.addEventListener('ended', onPause);
      document.addEventListener('visibilitychange', onVisibility);
      if (video!.canPlayType('application/vnd.apple.mpegurl')) video!.src = hlsUrl!;
      else {
        const { default: Hls } = await import('hls.js');
        if (!active) return;
        if (!Hls.isSupported()) { setFallback(true); return; }
        const hls = new Hls();
        destroy = () => hls.destroy();
        hls.on(Hls.Events.ERROR, (_event, data) => { if (active && data.fatal) setFallback(true); });
        hls.loadSource(hlsUrl!); hls.attachMedia(video!);
      }
    }
    void start().catch(() => { if (active) setFallback(true); });
    return () => {
      save(true); active = false;
      video.removeEventListener('loadedmetadata', onMetadata);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('timeupdate', onTime);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onPause);
      document.removeEventListener('visibilitychange', onVisibility);
      destroy(); video.removeAttribute('src'); video.load();
    };
  }, [fallback, hlsUrl, userId]);

  async function rememberEpisode() {
    const client = getSupabase();
    if (!client || !userId) return;
    try {
      const { data, error } = await client.from('watch_progress').select('episode,server').eq('user_id', userId).eq('movie_slug', progress.movie_slug).maybeSingle();
      if (error) throw error;
      if (data?.episode === progress.episode && data?.server === progress.server) return;
      const result = await client.from('watch_progress').upsert({ ...progress, user_id: userId, position: 0, duration: 0, completed: false, updated_at: new Date().toISOString() }, { onConflict: 'user_id,movie_slug' });
      if (result.error) throw result.error;
    } catch { setMessage('Chưa lưu được tập phim. Vui lòng thử lại.'); }
  }
  return <>
    <div className="player">
      {!fallback ? <video ref={videoRef} controls playsInline preload="metadata" aria-label={title} onError={() => setFallback(true)} /> : url ?
        <iframe src={url} title={title} onLoad={() => void rememberEpisode()} allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-forms allow-presentation" /> :
        <div className="notice"><h2>Chưa có link phát phù hợp</h2><p>Hãy thử server hoặc tập phim khác.</p></div>}
    </div>
    <p className="subline" role="status">{message || (!userId ? 'Đăng nhập để đồng bộ tiến độ xem giữa các thiết bị.' : fallback ? 'Trình phát nhúng: chỉ nhớ tập đã mở, không lưu được phút đang xem.' : 'Tự động lưu tiến độ khi xem, tạm dừng và chuyển tập.')}</p>
    {!fallback && url && <button className="btn" onClick={() => setFallback(true)}>Dùng trình phát nhúng nếu phim không chạy</button>}
  </>;
}
