'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabase } from '@/lib/supabase';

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

export function AccountButton() {
  const { user, ready } = useAccount();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function act() {
    const client = getSupabase();
    if (!client) { setError('Đăng nhập chưa được cấu hình.'); return; }
    setBusy(true); setError('');
    try {
      const result = user
        ? await client.auth.signOut({ scope: 'local' })
        : await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } });
      if (result.error) throw result.error;
    } catch { setError('Không thể thực hiện. Vui lòng thử lại.'); }
    finally { setBusy(false); }
  }
  return <div className="account-control">
    {user && <span className="account-name">{user.user_metadata.full_name || user.email || 'Tài khoản'}</span>}
    <button className="btn" disabled={!ready || busy} onClick={act}>{busy ? 'Đang xử lý…' : user ? 'Đăng xuất' : 'Đăng nhập Google'}</button>
    {error && <span role="alert" className="account-error">{error}</span>}
  </div>;
}
