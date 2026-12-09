'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';
import Link from 'next/link';
import { safeUrl } from '@/lib/movie-data.mjs';

const Context = createContext<{ user: User | null; ready: boolean }>({ user: null, ready: false });
export function AccountProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return <Context.Provider value={{ user, ready }}>{children}</Context.Provider>;
}
export const useAccount = () => useContext(Context);

export function AccountButton({ open, onToggle, onClose }: { open: boolean; onToggle: () => void; onClose: () => void }) {
  const { user, ready } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [failedAvatar, setFailedAvatar] = useState('');
  const name = user?.user_metadata.full_name || user?.email || 'Tài khoản';
  const avatar = safeUrl(user?.user_metadata.avatar_url || user?.user_metadata.picture);
  async function act() {
    const client = getSupabase();
    if (!client) { setError('Đăng nhập chưa được cấu hình.'); return; }
    setBusy(true); setError('');
    try {
      const result = user
        ? await client.auth.signOut({ scope: 'local' })
        : await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } });
      if (result.error) throw result.error;
      if (user) onClose();
    } catch { setError('Không thể thực hiện. Vui lòng thử lại.'); }
    finally { setBusy(false); }
  }
  return <div className="account-control">
    {user ? <>
      <button className="account-avatar" aria-label="Mở menu tài khoản" aria-expanded={open} aria-controls="account-panel" onClick={onToggle}>
        {avatar && failedAvatar !== avatar ? <img src={avatar} alt="Ảnh đại diện" referrerPolicy="no-referrer" onError={() => setFailedAvatar(avatar)} /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.5" /><path d="M5 21v-2a7 7 0 0 1 14 0v2" /></svg>}
      </button>
      {open && <div className="header-panel account-panel" id="account-panel" aria-label="Tài khoản">
        <div className="account-profile"><span className="panel-eyebrow">GÓC CỦA BẠN</span><strong>{name}</strong>{user.email && <span className="account-email">{user.email}</span>}</div>
        <Link className="panel-link" href="/dang-xem" onClick={onClose}><span aria-hidden="true">◷</span><span>Phim đang xem<small>Tiếp tục câu chuyện của bạn</small></span><span aria-hidden="true">›</span></Link>
        <Link className="panel-link" href="/yeu-thich" onClick={onClose}><span aria-hidden="true">♡</span><span>Phim yêu thích<small>Bộ sưu tập dành riêng cho bạn</small></span><span aria-hidden="true">›</span></Link>
        <div className="account-panel-footer"><button className="account-signout" disabled={busy} onClick={act}><span aria-hidden="true">↪</span>{busy ? 'Đang đăng xuất…' : 'Đăng xuất'}</button></div>
      </div>}
    </> : <button className="account-login" aria-label="Đăng nhập Google" disabled={!ready || busy} onClick={act}><span className="google-mark" aria-hidden="true">G</span><span className="account-login-label">{busy ? 'Đang xử lý…' : 'Đăng nhập Google'}</span></button>}
    {error && <span role="alert" className="account-error">{error}</span>}
  </div>;
}
